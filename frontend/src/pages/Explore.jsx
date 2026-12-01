import { useEffect, useState } from "react";

const loadIds = (key) => {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

const storeIds = (key, ids) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // storage not available - ignore
  }
};

const FILTERS = ["All", "Saved", "Tracked", "Closing soon"];

// Days left until a deadline like "2026-12-05", or null
const daysUntil = (deadline) => {
  if (!deadline) return null;
  const end = new Date(deadline);
  if (isNaN(end)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((end - today) / 86400000);
};

const isClosingSoon = (job) => {
  const days = daysUntil(job.deadline);
  return days !== null && days >= 0 && days <= 14;
};

const formatDate = (deadline) => {
  const date = new Date(deadline);
  if (isNaN(date)) return deadline;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

const SearchIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="16.5" y1="16.5" x2="21" y2="21" />
  </svg>
);

const BookmarkIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M6 3h12v18l-6-4-6 4z" />
  </svg>
);

// Explore page for searching and viewing internships
const Explore = () => {
// Search states
  const [role, setRole] = useState("");
  const [lastSearch, setLastSearch] = useState("");
  const [jobs, setJobs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // All internships from the backend
  const [allJobs, setAllJobs] = useState([]);
  const [recentError, setRecentError] = useState("");
  const [expandedJobId, setExpandedJobId] = useState(null);

  // Filters, saved and tracked
  const [filter, setFilter] = useState("All");
  const [savedIds, setSavedIds] = useState(() => loadIds("savedJobs"));
  const [trackedIds, setTrackedIds] = useState(() => loadIds("trackedJobs"));

  // Load internships when the page first opens
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs");
        if (!response.ok) throw new Error("Failed to fetch internships");

        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid response from backend");

        setAllJobs(data);
        setRecentError("");
      } catch (err) {
        console.error("Recent jobs error:", err);
        setRecentError("Unable to load internships. Please try again.");
      }
    };

    fetchJobs();
  }, []);

  // Search internships by job title
  const search = async (event) => {
    event.preventDefault();

    const keyword = role.trim();
    if (!keyword || loading) return;

    setLoading(true);
    setError("");
    setSearched(false);
    setJobs([]);

    try {
      const response = await fetch("/api/jobs/" + encodeURIComponent(keyword));
      if (!response.ok) throw new Error("Failed to fetch jobs");

      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid response from backend");

      setJobs(data);
      setLastSearch(keyword);
      setSearched(true);
    } catch (err) {
      console.error("Search error:", err);
      setError("Unable to search internships. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearched(false);
    setJobs([]);
    setRole("");
    setLastSearch("");
    setError("");
  };

  const toggleJob = (jobId) => {
    setExpandedJobId((previousId) => (previousId === jobId ? null : jobId));
  };

  const toggleId = (key, setIds) => (jobId) => {
    setIds((previous) => {
      const next = previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId];
      storeIds(key, next);
      return next;
    });
  };

  const toggleSaved = toggleId("savedJobs", setSavedIds);
  const toggleTracked = toggleId("trackedJobs", setTrackedIds);

  // Search results, or the 6 most recent - then the chosen filter
  const baseJobs = searched ? jobs : allJobs.slice(0, 6);
  const visibleJobs = baseJobs.filter((job) => {
    if (filter === "Saved") return savedIds.includes(job.id);
    if (filter === "Tracked") return trackedIds.includes(job.id);
    if (filter === "Closing soon") return isClosingSoon(job);
    return true;
  });

  const renderJobCard = (job) => {
    const isOpen = expandedJobId === job.id;
    const isSaved = savedIds.includes(job.id);
    const isTracked = trackedIds.includes(job.id);

    return (
      <article className="tk-card" key={job.id}>
        <div className="tk-card-top">
          <div className="tk-logo" aria-hidden="true">
            {(job.company || "?").charAt(0).toUpperCase()}
          </div>

          <div className="tk-card-info">
            <h3>{job.role}</h3>
            <p className="tk-company">{job.company}</p>

            <div className="tk-tags">
              <span className="tk-tag">
                {job.deadline
                  ? "Deadline: " + formatDate(job.deadline)
                  : "No deadline"}
              </span>
              {isClosingSoon(job) && (
                <span className="tk-tag tk-tag-urgent">Closing soon</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className={"tk-bookmark" + (isSaved ? " is-active" : "")}
            onClick={() => toggleSaved(job.id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? "Remove from saved" : "Save internship"}
          >
            <BookmarkIcon />
          </button>
        </div>

        {isOpen && (
          <div className="tk-details">
            <p>
              <strong>Description:</strong> {job.description || "Not provided"}
            </p>
            {job.applicationLink && (
              <a
                href={job.applicationLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Apply here →
              </a>
            )}
          </div>
        )}

        <div className="tk-card-bottom">
          <span className="tk-posted">
            Shared by {job.postedBy || "student"}
          </span>

          <div className="tk-actions">
            <button
              type="button"
              className="tk-btn tk-btn-outline"
              onClick={() => toggleJob(job.id)}
              aria-expanded={isOpen}
            >
              {isOpen ? "Hide details" : "Details"}
            </button>

            <button
              type="button"
              className={"tk-btn tk-btn-dark" + (isTracked ? " is-active" : "")}
              onClick={() => toggleTracked(job.id)}
              aria-pressed={isTracked}
            >
              {isTracked ? "✓ Tracking" : "Track application"}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <main>
      <h2>Find <i>your</i> internship.</h2>

      {/* Search form */}
              {/* Search */}
        <form className="tk-search" onSubmit={search}>
          <input
            type="text"
            placeholder="Search job titles..."
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
          <button
            type="submit"
            disabled={loading || !role.trim()}
            aria-label="Search"
          >
            {loading ? "…" : <SearchIcon />}
          </button>
        </form>
        {error && <p className="tk-message">{error}</p>}
    </main>
  );
};

export default Explore;