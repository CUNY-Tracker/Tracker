
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

// Explore page for searching and viewing internships
const Explore = () => {
  // AWS Cognito authentication
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  // Search states
  const [role, setRole] = useState("");
  const [jobs, setJobs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // All internship states
  const [allJobs, setAllJobs] = useState([]);
  const [allJobsError, setAllJobsError] = useState("");
  const [allJobsLoading, setAllJobsLoading] = useState(true);
  const [expandedJobId, setExpandedJobId] = useState(null);

  // Sorting and filtering states
  const [sortBy, setSortBy] = useState("newest");
  const [filterBy, setFilterBy] = useState("all");

  // Track internship reload requests
  const [reloadCount, setReloadCount] = useState(0);

  // Fetch all internships from the backend
  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    setAllJobsLoading(true);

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

  // Retry loading internships
  const retryAllJobs = () => {
    setAllJobsLoading(true);
    setAllJobsError("");
    setReloadCount((previous) => previous + 1);
  };

  // Search internships by job title or company name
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
        throw new Error("Please log in to access internships.");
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

  // Clear search results and return to all internships
  const clearSearch = () => {
    setRole("");
    setJobs([]);
    setSearched(false);
    setError("");
    setExpandedJobId(null);
  };

  // Get today's date in YYYY-MM-DD format
  const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Filter internships based on the selected option
  const filterJobs = (jobList) => {
    const today = getToday();

    switch (filterBy) {
      case "open":
        return jobList.filter(
          (job) => job.deadline && job.deadline >= today
        );

      case "closed":
        return jobList.filter(
          (job) => job.deadline && job.deadline < today
        );

      case "noDeadline":
        return jobList.filter(
          (job) => !job.deadline
        );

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
          (a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );

      case "oldest":
        return sortedJobs.sort(
          (a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );

      case "deadline":
        return sortedJobs.sort((a, b) => {
          if (!a.deadline && !b.deadline) return 0;
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;

          return new Date(a.deadline) - new Date(b.deadline);
        });

      case "companyAZ":
        return sortedJobs.sort(
          (a, b) => a.company.localeCompare(b.company)
        );

      case "companyZA":
        return sortedJobs.sort(
          (a, b) => b.company.localeCompare(a.company)
        );

      default:
        return sortedJobs;
    }
  };

  // Check whether an application link is safe to display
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

  // Expand or collapse an internship card
  const toggleJob = (jobId) => {
    setExpandedJobId((previousId) =>
      previousId === jobId ? null : jobId
    );
  };

  // Render a card with expandable internship details
  const renderJobCard = (job) => (
    <div className="job-card" key={job.id}>
      <button
        type="button"
        className="job-card-header"
        onClick={() => toggleJob(job.id)}
        aria-expanded={expandedJobId === job.id}
      >
        <div>
          <h3>{job.role}</h3>
          <p>{job.company}</p>
          <p>
            Deadline: {job.deadline || "Not provided"}
          </p>
        </div>

        <span>
          {expandedJobId === job.id ? "−" : "+"}
        </span>
      </button>

      {/* Show additional internship details */}
      {expandedJobId === job.id && (
        <div className="job-card-details">
          <p>
            <strong>Description:</strong>{" "}
            {job.description || "Not provided"}
          </p>

          <p>
            <strong>Posted by:</strong>{" "}
            {job.postedBy || "student"}
          </p>

          {/* Open the external application page */}
          {job.applicationLink &&
            isValidUrl(job.applicationLink) && (
              <a
                href={job.applicationLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Apply Here
              </a>
            )}
        </div>
      )}
    </div>
  );

  // Apply filters and sorting to internships
  const displayedJobs = sortJobs(filterJobs(jobs));
  const displayedAllJobs = sortJobs(filterJobs(allJobs));

  return (
    <main>
      <h2>Find <i>your</i> internship.</h2>

      {/* Search form */}
      <form className="search" onSubmit={search}>
        <input
          type="text"
          placeholder="Search company or job title"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !role.trim()}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {/* Clear search button */}
      {(searched || error) && (
        <button
          type="button"
          onClick={clearSearch}
          disabled={loading}
        >
          Clear Search
        </button>
      )}

      {/* Internship sorting options */}
      <div className="sort-section">
        <label htmlFor="sortBy">Sort by: </label>

        <select
          id="sortBy"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="deadline">
            Deadline: Soonest First
          </option>
          <option value="companyAZ">Company: A-Z</option>
          <option value="companyZA">Company: Z-A</option>
        </select>
      </div>

      {/* Internship filtering options */}
      <div className="filter-section">
        <label htmlFor="filterBy">Filter by: </label>

        <select
          id="filterBy"
          value={filterBy}
          onChange={(event) => setFilterBy(event.target.value)}
        >
          <option value="all">All Internships</option>
          <option value="open">Open Internships</option>
          <option value="closed">Closed Internships</option>
          <option value="noDeadline">No Deadline</option>
        </select>
      </div>

      {/* Search status */}
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading internships...</p>}

      {/* Display search results */}
      {searched && (
        <section className="jobs-section">
          <h2>Search Results</h2>

          <p>{displayedJobs.length} internships found.</p>

          {displayedJobs.length === 0 ? (
            <p>No matching internships found.</p>
          ) : (
            <div className="jobs-list">
              {displayedJobs.map(renderJobCard)}
            </div>
          )}
        </section>
      )}

      {/* Display all internships when there is no active search */}
      {!searched && !loading && !error && (
        <section className="jobs-section">
          <h2>All Internships</h2>

          {allJobsLoading ? (
            <p>Loading internships...</p>
          ) : allJobsError ? (
            <div>
              <p role="alert">{allJobsError}</p>

              <button
                type="button"
                onClick={retryAllJobs}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <p>
                {displayedAllJobs.length} internships found.
              </p>

              {displayedAllJobs.length === 0 ? (
                <p>No matching internships found.</p>
              ) : (
                <div className="jobs-list">
                  {displayedAllJobs.map(renderJobCard)}
                </div>
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
};

export default Explore;
