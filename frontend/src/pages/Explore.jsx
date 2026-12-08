import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import CompanyLogo from "../CompanyLogo";
import { getToday } from "../utils/date";
import "./Explore.css";

// Icons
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

const SAVED_KEY = "savedJobs";
const PAGE_SIZE = 10;

// Get the saved key for the current user
const getSavedKey = (userId) => (userId ? `${SAVED_KEY}:${userId}` : null);

// Convert IDs to strings and remove duplicates
const normalizeIds = (ids) => {
  if (!Array.isArray(ids)) return [];

  return [
    ...new Set(
      ids
        .filter((id) => typeof id === "string" || typeof id === "number")
        .map(String)
        .filter((id) => id.trim() !== ""),
    ),
  ];
};

// Read saved internships from local storage
const readSavedIds = (userId) => {
  const key = getSavedKey(userId);

  if (!key) return [];

  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");

    return normalizeIds(stored);
  } catch {
    return [];
  }
};

// Store saved internship IDs
const storeSavedIds = (userId, ids) => {
  const key = getSavedKey(userId);

  if (!key) return;

  try {
    localStorage.setItem(key, JSON.stringify(normalizeIds(ids)));
  } catch {
    // Storage unavailable
  }
};

// Remove saved internships that no longer exist
const syncSavedIds = (userId, jobList) => {
  if (!userId) return [];

  const savedIds = readSavedIds(userId);

  const validJobIds = new Set(jobList.map((job) => String(job.id)));

  const updatedIds = savedIds.filter((id) => validJobIds.has(id));

  storeSavedIds(userId, updatedIds);

  return updatedIds;
};

// Format the internship deadline
const formatDeadline = (deadline) => {
  if (!deadline) return "No deadline";

  const date = new Date(`${String(deadline).slice(0, 10)}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return deadline;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Check if an internship is related to CUNY
const isCunyOpportunity = (job) => {
  const postedBy = String(job.postedBy || "")
    .trim()
    .toLowerCase();

  if (postedBy === "cuny") {
    return true;
  }

  if (!job.applicationLink) {
    return false;
  }

  try {
    const url = new URL(job.applicationLink);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return false;
    }

    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

    // Match the CUNY domain and its subdomains
    return hostname === "cuny.edu" || hostname.endsWith(".cuny.edu");
  } catch {
    return false;
  }
};

const Explore = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  const userId = auth.user?.profile?.sub;

  // Reset page state when the user changes
  return (
    <ExploreContent
      key={userId || "guest"}
      userId={userId}
      accessToken={accessToken}
    />
  );
};

const ExploreContent = ({ userId, accessToken }) => {
  // Search states
  const [role, setRole] = useState("");
  const [jobs, setJobs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // All internship states
  const [allJobs, setAllJobs] = useState([]);
  const [requestError, setAllJobsError] = useState("");
  const [completedRequest, setCompletedRequest] = useState(null);

  const [expandedJobId, setExpandedJobId] = useState(null);

  // Sorting and filtering states
  const [sortBy, setSortBy] = useState("newest");
  const [filterBy, setFilterBy] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  // Saved internships
  const [savedIds, setSavedIds] = useState(() => readSavedIds(userId));

  // Check whether the current request has finished
  const allJobsLoading =
    Boolean(accessToken) &&
    (completedRequest?.token !== accessToken ||
      completedRequest?.reloadCount !== reloadCount);

  const allJobsError = allJobsLoading ? "" : requestError;

  // Fetch all internships from the backend
  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    fetch("/api/jobs", {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((response) => {
        if (response.status === 401) {
          throw new Error("Please log in to access internships.");
        }

        if (!response.ok) {
          throw new Error("Unable to load internships. Please try again.");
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

        // Sync saved IDs only after loading the complete job list
        const updatedIds = syncSavedIds(userId, data);

        setSavedIds(updatedIds);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        console.error("All jobs error:", err);

        setAllJobsError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCompletedRequest({
            token: accessToken,
            reloadCount,
          });
        }
      });

    return () => controller.abort();
  }, [reloadCount, accessToken, userId]);

  // Retry loading internships
  const retryAllJobs = () => {
    setCurrentPage(1);
    setAllJobsError("");
    setReloadCount((previous) => previous + 1);
  };

  // Search internships by company or job title
  const search = async (event) => {
    event.preventDefault();

    const keyword = role.trim();

    if (!keyword || loading) return;

    setCurrentPage(1);
    setLoading(true);
    setError("");
    setSearched(false);
    setJobs([]);
    setExpandedJobId(null);

    try {
      const response = await fetch("/api/jobs/" + encodeURIComponent(keyword), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.status === 401) {
        throw new Error("Please log in to access internships.");
      }

      if (!response.ok) {
        throw new Error("Unable to search internships. Please try again.");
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

  // Clear the search and show all internships
  const clearSearch = () => {
    setCurrentPage(1);
    setRole("");
    setJobs([]);
    setSearched(false);
    setError("");
    setExpandedJobId(null);
  };

  // Filter internships
  const filterJobs = (jobList) => {
    const today = getToday();

    switch (filterBy) {
      case "open":
        return jobList.filter(
          (job) => job.deadline && String(job.deadline).slice(0, 10) >= today,
        );

      case "closed":
        return jobList.filter(
          (job) => job.deadline && String(job.deadline).slice(0, 10) < today,
        );

      case "noDeadline":
        return jobList.filter((job) => !job.deadline);

      case "cuny":
        return jobList.filter(isCunyOpportunity);

      default:
        return jobList;
    }
  };

  // Sort internships based on the selected option
  const sortJobs = (jobList) => {
    const sortedJobs = [...jobList];

    switch (sortBy) {
      case "newest":
        return sortedJobs.sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
        );

      case "oldest":
        return sortedJobs.sort(
          (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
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
          (a.company || "").localeCompare(b.company || ""),
        );

      case "companyZA":
        return sortedJobs.sort((a, b) =>
          (b.company || "").localeCompare(a.company || ""),
        );

      default:
        return sortedJobs;
    }
  };

  // Check if the application link is valid
  const isValidUrl = (value) => {
    try {
      const url = new URL(value);

      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  };

  // Expand or collapse internship details
  const toggleJob = (jobId) => {
    setExpandedJobId((previousId) => (previousId === jobId ? null : jobId));
  };

  // Save or remove an internship using string IDs
  const toggleSaved = (jobId) => {
    if (!userId) return;

    const id = String(jobId);

    const next = savedIds.includes(id)
      ? savedIds.filter((savedId) => savedId !== id)
      : [...savedIds, id];

    storeSavedIds(userId, next);

    setSavedIds(next);
  };

  // Render an internship card
  const renderJobCard = (job) => {
    const expanded = expandedJobId === job.id;

    const saved = savedIds.includes(String(job.id));

    return (
      <article className="explore-card" key={job.id}>
        {/* Job title, company and bookmark */}

        <div className="explore-card-main">
          <CompanyLogo
            className="explore-company-icon"
            company={job.company}
            link={job.applicationLink}
          />

          <div className="explore-card-content">
            <h3>{job.role}</h3>

            <p className="explore-company-name">{job.company}</p>
          </div>

          <button
            type="button"
            className={`explore-bookmark ${saved ? "is-saved" : ""}`}
            onClick={() => toggleSaved(job.id)}
            aria-label={saved ? "Remove saved internship" : "Save internship"}
            aria-pressed={saved}
            title={saved ? "Remove from saved" : "Save internship"}
          >
            <BookmarkIcon filled={saved} />
          </button>
        </div>

        {/* Internship tags and details button */}

        <div className="explore-card-bottom">
          <div className="explore-tags">
            <span className="explore-tag">Internship</span>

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

            <span aria-hidden="true">{expanded ? "↑" : "→"}</span>
          </button>
        </div>

        {/* Expanded internship details */}

        {expanded && (
          <div className="explore-card-details">
            <p>
              <strong>Description</strong>

              <span>{job.description || "Not provided"}</span>
            </p>

            <p>
              <strong>Posted by</strong>

              <span>{job.postedBy || "student"}</span>
            </p>

            {job.applicationLink && isValidUrl(job.applicationLink) && (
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

  // Apply filtering and sorting
  const displayedJobs = sortJobs(filterJobs(jobs));

  const displayedAllJobs = sortJobs(filterJobs(allJobs));

  const visibleJobs = searched ? displayedJobs : displayedAllJobs;

  // Calculate the total number of pages
  const totalPages = Math.max(1, Math.ceil(visibleJobs.length / PAGE_SIZE));

  const safePage = Math.min(currentPage, totalPages);

  // Get internships for the current page
  const paginatedJobs = visibleJobs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  // Change page and close expanded details
  const changePage = (page) => {
    setCurrentPage(page);
    setExpandedJobId(null);
  };

  return (
    <main className="explore-page">
      {/* Page heading */}

      <section className="explore-hero">
        <h1>Explore internships</h1>

        <p>
          Discover opportunities that match your interests and career goals.
        </p>
      </section>

      {/* Search bar */}

      <form className="explore-search" onSubmit={search}>
        <span className="explore-search-icon">
          <SearchIcon />
        </span>

        <input
          type="text"
          placeholder="Search companies or job titles..."
          value={role}
          onChange={(event) => setRole(event.target.value)}
          disabled={loading}
          aria-label="Search internships"
        />

        <button type="submit" disabled={loading || !role.trim()}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {/* Clear search button */}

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

      {/* Internship results */}

      <section className="explore-results">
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
              onChange={(event) => {
                setFilterBy(event.target.value);
                changePage(1);
              }}
            >
              <option value="all">All internships</option>

              <option value="open">Open internships</option>

              <option value="closed">Closed internships</option>

              <option value="noDeadline">No deadline</option>

              <option value="cuny">CUNY opportunities</option>
            </select>

            {/* Sorting dropdown */}

            <select
              aria-label="Sort internships"
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                changePage(1);
              }}
            >
              <option value="newest">Newest first</option>

              <option value="oldest">Oldest first</option>

              <option value="deadline">Deadline: soonest</option>

              <option value="companyAZ">Company: A-Z</option>

              <option value="companyZA">Company: Z-A</option>
            </select>
          </div>
        </div>

        {/* Search error */}

        {error && (
          <p className="explore-message" role="alert">
            {error}
          </p>
        )}

        {/* Loading error and retry button */}

        {!searched && allJobsError && (
          <div className="explore-message">
            <p role="alert">{allJobsError}</p>

            <button
              type="button"
              className="explore-retry"
              onClick={retryAllJobs}
            >
              Retry
            </button>
          </div>
        )}

        {/* Display loading, empty or internship results */}

        {loading || (!searched && allJobsLoading) ? (
          <p className="explore-message">Loading internships...</p>
        ) : !error && (searched || !allJobsError) ? (
          visibleJobs.length === 0 ? (
            <div className="explore-empty">
              <h3>No internships found</h3>

              <p>
                Try another search or adjust your filters to find more
                opportunities.
              </p>
            </div>
          ) : (
            <>
              <div className="explore-jobs-list">
                {paginatedJobs.map(renderJobCard)}
              </div>

              {/* Pagination buttons */}

              {totalPages > 1 && (
                <nav
                  className="explore-pagination"
                  aria-label="Internship pages"
                >
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => changePage(safePage - 1)}
                  >
                    Previous
                  </button>

                  <span aria-live="polite">
                    Page {safePage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => changePage(safePage + 1)}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )
        ) : null}
      </section>
    </main>
  );
};

export default Explore;
