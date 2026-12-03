
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import "./Explore.css";

/* ========================================
   ICONS
======================================== */

function SearchIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function BookmarkIcon({ filled }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
    </svg>
  );
}

/* ========================================
   SAVED INTERNSHIPS
======================================== */

const SAVED_KEY = "savedJobs";

const getSavedKey = (userId) =>
  `${SAVED_KEY}:${userId || "guest"}`;

const readSavedIds = (userId) => {
  try {
    const stored = JSON.parse(
      localStorage.getItem(getSavedKey(userId)) || "[]"
    );

    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

/* ========================================
   DATE FORMATTING
======================================== */

const formatDeadline = (deadline) => {
  if (!deadline) return "No deadline";

  const date = new Date(
    `${String(deadline).slice(0, 10)}T12:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return deadline;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/* ========================================
   EXPLORE COMPONENT
======================================== */

const Explore = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  const userId =
    auth.user?.profile?.sub ||
    auth.user?.profile?.email ||
    "guest";

  /* Search states */

  const [role, setRole] = useState("");
  const [jobs, setJobs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* All internship states */

  const [allJobs, setAllJobs] = useState([]);
  const [allJobsError, setAllJobsError] = useState("");
  const [allJobsLoading, setAllJobsLoading] = useState(true);

  /* Card states */

  const [expandedJobId, setExpandedJobId] = useState(null);

  /* Sorting and filtering */

  const [sortBy, setSortBy] = useState("newest");
  const [filterBy, setFilterBy] = useState("all");

  /* Reload state */

  const [reloadCount, setReloadCount] = useState(0);

  /* Saved internships */

  const [savedIds, setSavedIds] = useState(() =>
    readSavedIds(userId)
  );

  useEffect(() => {
    setSavedIds(readSavedIds(userId));
  }, [userId]);

  /* ========================================
     FETCH ALL INTERNSHIPS
  ======================================== */

  useEffect(() => {
    if (!accessToken) {
      setAllJobsLoading(false);
      return;
    }

    const controller = new AbortController();

    setAllJobsLoading(true);
    setAllJobsError("");

    fetch("/api/jobs", {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((response) => {
        if (response.status === 401) {
          throw new Error(
            "Please log in to access internships."
          );
        }

        if (!response.ok) {
          throw new Error(
            "Unable to load internships. Please try again."
          );
        }

        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Invalid response from backend.");
        }

        if (controller.signal.aborted) return;

        setAllJobs(data);
        setAllJobsError("");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        console.error("All jobs error:", err);
        setAllJobsError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setAllJobsLoading(false);
        }
      });

    return () => controller.abort();
  }, [reloadCount, accessToken]);

  /* ========================================
     RETRY FETCH
  ======================================== */

  const retryAllJobs = () => {
    setAllJobsLoading(true);
    setAllJobsError("");
    setReloadCount((previous) => previous + 1);
  };

  /* ========================================
     SEARCH INTERNSHIPS
  ======================================== */

  const search = async (event) => {
    event.preventDefault();

    const keyword = role.trim();

    if (!keyword || loading) return;

    setLoading(true);
    setError("");
    setSearched(false);
    setJobs([]);
    setExpandedJobId(null);

    try {
      const response = await fetch(
        "/api/jobs/" + encodeURIComponent(keyword),
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (response.status === 401) {
        throw new Error(
          "Please log in to access internships."
        );
      }

      if (!response.ok) {
        throw new Error(
          "Unable to search internships. Please try again."
        );
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid response from backend.");
      }

      setJobs(data);
      setSearched(true);
    } catch (err) {
      console.error("Search error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ========================================
     CLEAR SEARCH
  ======================================== */

  const clearSearch = () => {
    setRole("");
    setJobs([]);
    setSearched(false);
    setError("");
    setExpandedJobId(null);
  };

  /* ========================================
     DATE HELPER
  ======================================== */

  const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  /* ========================================
     FILTER INTERNSHIPS
  ======================================== */

  const filterJobs = (jobList) => {
    const today = getToday();

    switch (filterBy) {
      case "open":
        return jobList.filter(
          (job) =>
            job.deadline &&
            String(job.deadline).slice(0, 10) >= today
        );

      case "closed":
        return jobList.filter(
          (job) =>
            job.deadline &&
            String(job.deadline).slice(0, 10) < today
        );

      case "noDeadline":
        return jobList.filter((job) => !job.deadline);

      default:
        return jobList;
    }
  };

  /* ========================================
     SORT INTERNSHIPS
  ======================================== */

  const sortJobs = (jobList) => {
    const sortedJobs = [...jobList];

    switch (sortBy) {
      case "newest":
        return sortedJobs.sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        );

      case "oldest":
        return sortedJobs.sort(
          (a, b) =>
            new Date(a.createdAt || 0) -
            new Date(b.createdAt || 0)
        );

      case "deadline":
        return sortedJobs.sort((a, b) => {
          if (!a.deadline && !b.deadline) return 0;
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;

          return new Date(a.deadline) - new Date(b.deadline);
        });

      case "companyAZ":
        return sortedJobs.sort((a, b) =>
          (a.company || "").localeCompare(b.company || "")
        );

      case "companyZA":
        return sortedJobs.sort((a, b) =>
          (b.company || "").localeCompare(a.company || "")
        );

      default:
        return sortedJobs;
    }
  };

  /* ========================================
     VALIDATE APPLICATION URL
  ======================================== */

  const isValidUrl = (value) => {
    try {
      const url = new URL(value);

      return (
        url.protocol === "http:" ||
        url.protocol === "https:"
      );
    } catch {
      return false;
    }
  };

  /* ========================================
     EXPAND / COLLAPSE CARD
  ======================================== */

  const toggleJob = (jobId) => {
    setExpandedJobId((previousId) =>
      previousId === jobId ? null : jobId
    );
  };

  /* ========================================
     SAVE / UNSAVE INTERNSHIP
  ======================================== */

  const toggleSaved = (jobId) => {
    const id = String(jobId);

    setSavedIds((previous) => {
      const next = previous.map(String).includes(id)
        ? previous.filter(
            (savedId) => String(savedId) !== id
          )
        : [...previous, id];

      localStorage.setItem(
        getSavedKey(userId),
        JSON.stringify(next)
      );

      return next;
    });
  };

  /* ========================================
     RENDER INTERNSHIP CARD
  ======================================== */

  const renderJobCard = (job) => {
    const expanded = expandedJobId === job.id;

    const saved = savedIds
      .map(String)
      .includes(String(job.id));

    return (
      <article className="explore-card" key={job.id}>
        {/* Top row: icon, title, company, bookmark */}

        <div className="explore-card-main">
          <div className="explore-company-icon">
            <BuildingIcon />
          </div>

          <div className="explore-card-content">
            <h3>{job.role}</h3>

            <p className="explore-company-name">
              {job.company}
            </p>
          </div>

          <button
            type="button"
            className={`explore-bookmark ${
              saved ? "is-saved" : ""
            }`}
            onClick={() => toggleSaved(job.id)}
            aria-label={
              saved
                ? "Remove saved internship"
                : "Save internship"
            }
            aria-pressed={saved}
            title={
              saved
                ? "Remove from saved"
                : "Save internship"
            }
          >
            <BookmarkIcon filled={saved} />
          </button>
        </div>

        {/* Bottom row: tags and View details */}

        <div className="explore-card-bottom">
          <div className="explore-tags">
            <span className="explore-tag">
              Internship
            </span>

            <span className="explore-tag explore-deadline">
              <CalendarIcon />
              {formatDeadline(job.deadline)}
            </span>
          </div>

          <button
            type="button"
            className="explore-details-button"
            onClick={() => toggleJob(job.id)}
            aria-expanded={expanded}
          >
            {expanded ? "Hide details" : "View details"}

            <span aria-hidden="true">
              {expanded ? "↑" : "→"}
            </span>
          </button>
        </div>

        {/* Expanded internship details */}

        {expanded && (
          <div className="explore-card-details">
            <p>
              <strong>Description</strong>

              <span>
                {job.description || "Not provided"}
              </span>
            </p>

            <p>
              <strong>Posted by</strong>

              <span>
                {job.postedBy || "student"}
              </span>
            </p>

            {job.applicationLink &&
              isValidUrl(job.applicationLink) && (
                <a
                  href={job.applicationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="explore-apply"
                >
                  Apply Here
                  <span aria-hidden="true">↗</span>
                </a>
              )}
          </div>
        )}
      </article>
    );
  };

  /* ========================================
     APPLY FILTERING AND SORTING
  ======================================== */

  const displayedJobs = sortJobs(filterJobs(jobs));

  const displayedAllJobs = sortJobs(filterJobs(allJobs));

  const visibleJobs = searched
    ? displayedJobs
    : displayedAllJobs;

  /* ========================================
     PAGE
  ======================================== */

  return (
    <main className="explore-page">
      {/* Heading */}

      <section className="explore-hero">
        <h1>Explore internships</h1>

        <p>
          Discover opportunities that match your interests
          and career goals.
        </p>
      </section>

      {/* Search bar */}

      <form
        className="explore-search"
        onSubmit={search}
      >
        <span className="explore-search-icon">
          <SearchIcon />
        </span>

        <input
          type="text"
          placeholder="Search companies or job titles..."
          value={role}
          onChange={(event) =>
            setRole(event.target.value)
          }
          disabled={loading}
          aria-label="Search internships"
        />

        <button
          type="submit"
          disabled={loading || !role.trim()}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {/* Clear search */}

      {(searched || error) && (
        <button
          type="button"
          className="explore-clear"
          onClick={clearSearch}
          disabled={loading}
        >
          Clear search
        </button>
      )}

      {/* Results */}

      <section className="explore-results">
        {/* Count, filters and sorting */}

        <div className="explore-toolbar">
          <p className="explore-count">
            {loading || (!searched && allJobsLoading)
              ? "Loading internships..."
              : `${visibleJobs.length} internships found`}
          </p>

          <div className="explore-controls">
            {/* Filter dropdown */}

            <select
              aria-label="Filter internships"
              value={filterBy}
              onChange={(event) =>
                setFilterBy(event.target.value)
              }
            >
              <option value="all">
                All internships
              </option>

              <option value="open">
                Open internships
              </option>

              <option value="closed">
                Closed internships
              </option>

              <option value="noDeadline">
                No deadline
              </option>
            </select>

            {/* Sorting dropdown */}

            <select
              aria-label="Sort internships"
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value)
              }
            >
              <option value="newest">
                Newest first
              </option>

              <option value="oldest">
                Oldest first
              </option>

              <option value="deadline">
                Deadline: soonest
              </option>

              <option value="companyAZ">
                Company: A-Z
              </option>

              <option value="companyZA">
                Company: Z-A
              </option>
            </select>
          </div>
        </div>

        {/* Search error */}

        {error && (
          <p
            className="explore-message"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Backend loading error */}

        {!searched && allJobsError && (
          <div className="explore-message">
            <p role="alert">
              {allJobsError}
            </p>

            <button
              type="button"
              className="explore-retry"
              onClick={retryAllJobs}
            >
              Retry
            </button>
          </div>
        )}

        {/* Internship results */}

        {loading ||
        (!searched && allJobsLoading) ? (
          <p className="explore-message">
            Loading internships...
          </p>
        ) : !error &&
          (searched || !allJobsError) ? (
          visibleJobs.length === 0 ? (
            <div className="explore-empty">
              <h3>No internships found</h3>

              <p>
                Try another search or adjust your
                filters to find more opportunities.
              </p>
            </div>
          ) : (
            <div className="explore-jobs-list">
              {visibleJobs.map(renderJobCard)}
            </div>
          )
        ) : null}
      </section>
    </main>
  );
};

export default Explore;
