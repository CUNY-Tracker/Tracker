import { Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

import Explore from "./pages/Explore";
import Post from "./pages/Post";
import Admin from "./pages/Admin";
import Navbar from "./Navbar";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Welcome from "./pages/Welcome";
import CompanyLogo from "./CompanyLogo";

import "./App.css";
import "./Home.css";

// Get user groups from the access token
const getUserGroups = (auth) => {
  const token = auth.user?.access_token;
  if (!token) return [];

  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");

    const decoded = JSON.parse(atob(base64));

    return Array.isArray(decoded["cognito:groups"])
      ? decoded["cognito:groups"]
      : [];
  } catch {
    return [];
  }
};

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

// Read saved or tracked internships
const loadIds = (key) => {
  if (!key) return [];

  try {
    const ids = JSON.parse(localStorage.getItem(key));

    return normalizeIds(ids);
  } catch {
    return [];
  }
};

// Store internship IDs
const storeIds = (key, ids) => {
  if (!key) return;

  try {
    localStorage.setItem(key, JSON.stringify(normalizeIds(ids)));
  } catch {
    // Storage unavailable
  }
};

// Remove IDs that no longer exist in the backend
const syncIds = (key, jobList) => {
  if (!key) return [];

  const ids = loadIds(key);

  const validIds = new Set(jobList.map((job) => String(job.id)));

  const updatedIds = ids.filter((id) => validIds.has(id));

  storeIds(key, updatedIds);

  return updatedIds;
};

const FILTERS = ["All", "Saved", "Tracked", "Closing soon"];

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

const SearchIcon = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m16.5 16.5 4.5 4.5" />
  </svg>
);

const BookmarkIcon = ({ size = 21 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 3h12v18l-6-4-6 4z" />
  </svg>
);

const StatIcon = ({ type }) => {
  if (type === "saved") {
    return <BookmarkIcon size={17} />;
  }

  if (type === "tracked") {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12l4 4L19 6" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
};

const FILTER_CONTENT = {
  All: {
    title: "Recent internships",
    subtitle: "Opportunities shared by the community.",
    emptyTitle: "No internships available yet",
    emptyText: "New opportunities will appear here once they are posted.",
  },

  Saved: {
    title: "Saved internships",
    subtitle: "Opportunities you bookmarked for later.",
    emptyTitle: "No saved internships yet",
    emptyText: "Internships you bookmark will appear here.",
  },

  Tracked: {
    title: "Tracked applications",
    subtitle: "Keep up with the opportunities you're following.",
    emptyTitle: "You're not tracking any internships yet",
    emptyText: "Start tracking an internship to see it here.",
  },

  "Closing soon": {
    title: "Closing soon",
    subtitle: "Internships with deadlines in the next 14 days.",
    emptyTitle: "No internships closing soon",
    emptyText: "There are no upcoming deadlines to display right now.",
  },
};

const Home = () => {
  const auth = useAuth();

  const accessToken = auth.user?.access_token;

  const groups = getUserGroups(auth);

  const isPoster = groups.includes("Poster");

  const userId = auth.user?.profile?.sub;

  // Reset dashboard state when the user changes
  return (
    <HomeContent
      key={userId || "guest"}
      userId={userId}
      accessToken={accessToken}
      isPoster={isPoster}
    />
  );
};

const HomeContent = ({ userId, accessToken, isPoster }) => {
  const savedKey = userId ? `savedJobs:${userId}` : null;

  const trackedKey = userId ? `trackedJobs:${userId}` : null;

  const [role, setRole] = useState("");
  const [lastSearch, setLastSearch] = useState("");
  const [jobs, setJobs] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [allJobs, setAllJobs] = useState([]);
  const [requestError, setRecentError] = useState("");
  const [completedRequest, setCompletedRequest] = useState(null);

  const [reloadCount, setReloadCount] = useState(0);

  const [expandedJobId, setExpandedJobId] = useState(null);

  const [filter, setFilter] = useState("All");

  const [savedIds, setSavedIds] = useState(() => loadIds(savedKey));

  const [trackedIds, setTrackedIds] = useState(() => loadIds(trackedKey));

  // Check whether the current request has finished
  const recentLoading =
    Boolean(accessToken) &&
    (completedRequest?.token !== accessToken ||
      completedRequest?.reloadCount !== reloadCount);

  const recentError = recentLoading ? "" : requestError;

  // Load internships from backend
  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs", {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch internships");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid response from backend");
        }

        if (controller.signal.aborted) return;

        setAllJobs(data);
        setRecentError("");

        // Sync IDs only after loading the complete job list
        setSavedIds(syncIds(savedKey, data));
        setTrackedIds(syncIds(trackedKey, data));
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Recent jobs error:", err);

        setRecentError("Unable to load internships. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setCompletedRequest({
            token: accessToken,
            reloadCount,
          });
        }
      }
    };

    fetchJobs();

    return () => controller.abort();
  }, [accessToken, reloadCount, savedKey, trackedKey]);

  // Search by internship title
  const search = async (event) => {
    event.preventDefault();

    const keyword = role.trim();

    if (!keyword || loading) return;

    setLoading(true);
    setError("");
    setSearched(false);
    setJobs([]);

    try {
      const response = await fetch("/api/jobs/" + encodeURIComponent(keyword), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch jobs");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid response from backend");
      }

      setJobs(data);
      setLastSearch(keyword);
      setSearched(true);
      setFilter("All");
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
    setFilter("All");
  };

  const toggleJob = (jobId) => {
    setExpandedJobId((previousId) => (previousId === jobId ? null : jobId));
  };

  // Save or remove an internship using string IDs
  const toggleId = (key, ids, setIds) => (jobId) => {
    if (!key) return;

    const id = String(jobId);

    const next = ids.includes(id)
      ? ids.filter((savedId) => savedId !== id)
      : [...ids, id];

    storeIds(key, next);

    setIds(next);
  };

  const toggleSaved = toggleId(savedKey, savedIds, setSavedIds);

  const toggleTracked = toggleId(trackedKey, trackedIds, setTrackedIds);

  // Search results or recent internships
  const baseJobs = searched
    ? jobs
    : filter === "All"
      ? allJobs.slice(0, 6)
      : allJobs;

  const visibleJobs = baseJobs.filter((job) => {
    const id = String(job.id);

    if (filter === "Saved") {
      return savedIds.includes(id);
    }

    if (filter === "Tracked") {
      return trackedIds.includes(id);
    }

    if (filter === "Closing soon") {
      return isClosingSoon(job);
    }

    return true;
  });

  const filterContent = FILTER_CONTENT[filter];

  const resultTitle = searched
    ? `Results for "${lastSearch}"`
    : filterContent.title;

  const resultSubtitle = searched
    ? "Internships matching your search."
    : filterContent.subtitle;

  const showRecentError = Boolean(recentError) && !searched;

  const isBusy = loading || (recentLoading && !searched);

  const renderJobCard = (job) => {
    const id = String(job.id);

    const isOpen = expandedJobId === job.id;

    const isSaved = savedIds.includes(id);

    const isTracked = trackedIds.includes(id);

    return (
      <article className="tk-card" key={job.id}>
        <div className="tk-card-top">
          <CompanyLogo
            className="tk-logo"
            company={job.company}
            link={job.applicationLink}
          />

          <div className="tk-card-info">
            <h3>{job.role}</h3>
            <p className="tk-company">{job.company}</p>
          </div>

          <button
            type="button"
            className={"tk-bookmark" + (isSaved ? " is-active" : "")}
            onClick={() => toggleSaved(job.id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? "Remove from saved" : "Save internship"}
            title={isSaved ? "Remove from saved" : "Save internship"}
          >
            <BookmarkIcon />
          </button>
        </div>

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
              {isOpen ? "Hide details" : "View details →"}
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
    <main className="trackers-home-main">
      <div className="tk-page">
        {/* Dashboard heading */}
        <section className="tk-hero">
          <p className="tk-eyebrow">Your internship dashboard</p>

          <h1>Your Dashboard</h1>

          <p>
            Keep track of your applications, upcoming interviews, and next
            opportunities.
          </p>
        </section>

        {/* Search */}
        <form className="tk-search" onSubmit={search} role="search">
          <span className="tk-search-icon">
            <SearchIcon />
          </span>

          <input
            type="search"
            placeholder="Search internships by job title..."
            aria-label="Search internships by job title"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />

          <button type="submit" disabled={loading || !role.trim()}>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {/* Summary cards */}
        <div className="tk-stats">
          <div className="tk-stat">
            <span className="tk-stat-label">
              <span className="tk-stat-icon">
                <StatIcon type="opportunities" />
              </span>
              Opportunities
            </span>

            <strong>{allJobs.length}</strong>
          </div>

          <div className="tk-stat">
            <span className="tk-stat-label">
              <span className="tk-stat-icon">
                <StatIcon type="saved" />
              </span>
              Saved
            </span>

            <strong>{savedIds.length}</strong>
          </div>

          <div className="tk-stat">
            <span className="tk-stat-label">
              <span className="tk-stat-icon">
                <StatIcon type="tracked" />
              </span>
              Tracked
            </span>

            <strong>{trackedIds.length}</strong>
          </div>
        </div>

        {/* Results and filters */}
        <section className="tk-results">
          <div className="tk-results-top">
            <div className="tk-list-header">
              <h2>{resultTitle}</h2>

              <p className="tk-list-subtitle">{resultSubtitle}</p>
            </div>

            <div className="tk-filters" aria-label="Internship filters">
              {FILTERS.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={"tk-chip" + (filter === name ? " is-active" : "")}
                  onClick={() => setFilter(name)}
                  aria-pressed={filter === name}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="tk-results-toolbar">
            <p className="tk-count">
              {isBusy
                ? "Loading internships..."
                : showRecentError || error
                  ? "Results unavailable"
                  : `${visibleJobs.length} ${
                      visibleJobs.length === 1 ? "internship" : "internships"
                    }`}
            </p>

            {searched ? (
              <button type="button" className="tk-link" onClick={clearSearch}>
                ← Back to recent
              </button>
            ) : filter === "All" ? (
              <Link to="/explore" className="tk-link">
                See all internships →
              </Link>
            ) : null}
          </div>

          {error && (
            <p className="tk-message" role="alert">
              {error}
            </p>
          )}

          {showRecentError && (
            <div className="tk-empty" role="alert">
              <h3>Couldn't load internships</h3>

              <p>{recentError}</p>

              <button
                type="button"
                className="tk-btn tk-btn-outline tk-retry"
                onClick={() => setReloadCount((count) => count + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {isBusy && (
            <p className="tk-message" role="status">
              Loading internships...
            </p>
          )}

          {!isBusy &&
            !showRecentError &&
            !error &&
            visibleJobs.length === 0 && (
              <div className="tk-empty">
                <h3>
                  {searched
                    ? "No matching internships found"
                    : filterContent.emptyTitle}
                </h3>

                <p>
                  {searched
                    ? "Try searching for a different job title."
                    : filterContent.emptyText}
                </p>
              </div>
            )}

          {!isBusy && !showRecentError && !error && visibleJobs.length > 0 && (
            <div className="tk-list">{visibleJobs.map(renderJobCard)}</div>
          )}
        </section>

        {/* Posting section: Posters only */}
        {isPoster && (
          <section className="tk-post">
            <div>
              <h2>Found an opportunity?</h2>

              <p>Share it with other students!</p>
            </div>

            <Link to="/post" className="tk-btn tk-btn-dark">
              + Post Internship
            </Link>
          </section>
        )}
      </div>
    </main>
  );
};

const TrackersLayout = ({ children }) => {
  return (
    <div className="trackers-layout">
      <div className="navbar-stack">
        <Navbar />
      </div>

      {children}
    </div>
  );
};

const ProtectedRoute = ({
  children,
  posterOnly = false,
  adminOnly = false,
}) => {
  const auth = useAuth();
  const location = useLocation();

  if (auth.isLoading) {
    return <p>Checking login status...</p>;
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const groups = getUserGroups(auth);

  if (posterOnly && !groups.includes("Poster")) {
    return <Navigate to="/home" replace />;
  }

  if (adminOnly && !groups.includes("Admin")) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <TrackersLayout>
              <Home />
            </TrackersLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/explore"
        element={
          <ProtectedRoute>
            <TrackersLayout>
              <Explore />
            </TrackersLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/post"
        element={
          <ProtectedRoute posterOnly>
            <TrackersLayout>
              <Post />
            </TrackersLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <TrackersLayout>
              <Admin />
            </TrackersLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/about"
        element={
          <ProtectedRoute>
            <TrackersLayout>
              <About />
            </TrackersLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
