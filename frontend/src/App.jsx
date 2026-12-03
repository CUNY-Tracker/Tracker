
import { Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import Explore from "./pages/Explore";
import Post from "./pages/Post";
import Admin from "./pages/Admin";
import Navbar from "./Navbar";
import "./App.css";
import "./Home.css";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Welcome from "./pages/Welcome";

// ---------- Helpers ----------

// Read Cognito groups from the access token
const getUserGroups = (auth) => {
  const token = auth.user?.access_token;

  if (!token) return [];

  try {
    const payload = token.split(".")[1];
    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const decoded = JSON.parse(atob(base64));

    return Array.isArray(decoded["cognito:groups"])
      ? decoded["cognito:groups"]
      : [];
  } catch {
    return [];
  }
};

// Saved / tracked internships are kept separately for each account
const loadIds = (key) => {
  if (!key) return [];

  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

const storeIds = (key, ids) => {
  if (!key) return;

  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Storage not available - ignore
  }
};

const FILTERS = ["All", "Saved", "Tracked", "Closing soon"];

// Days left until a deadline, or null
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
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="11" cy="11" r="7" />
    <line x1="16.5" y1="16.5" x2="21" y2="21" />
  </svg>
);

const BookmarkIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
  >
    <path d="M6 3h12v18l-6-4-6 4z" />
  </svg>
);

// ---------- Home page ----------

const Home = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  // Only Posters can see the posting section
  const groups = getUserGroups(auth);
  const isPoster = groups.includes("Poster");

  // Unique Cognito account ID
  const userId = auth.user?.profile?.sub;

  // Each account gets its own saved/tracked storage
  const savedKey = userId ? `savedJobs:${userId}` : null;
  const trackedKey = userId ? `trackedJobs:${userId}` : null;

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

  const [savedIds, setSavedIds] = useState(() => loadIds(savedKey));
  const [trackedIds, setTrackedIds] = useState(() => loadIds(trackedKey));

  // Reload personal lists when the account changes
  useEffect(() => {
    setSavedIds(loadIds(savedKey));
    setTrackedIds(loadIds(trackedKey));
  }, [savedKey, trackedKey]);

  // Load internships when the page first opens
  useEffect(() => {
    if (!accessToken) return;

    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs", {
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

        setAllJobs(data);
        setRecentError("");
      } catch (err) {
        console.error("Recent jobs error:", err);
        setRecentError("Unable to load internships. Please try again.");
      }
    };

    fetchJobs();
  }, [accessToken]);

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
      const response = await fetch(
        "/api/jobs/" + encodeURIComponent(keyword),
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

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
    setExpandedJobId((previousId) =>
      previousId === jobId ? null : jobId
    );
  };

  const toggleId = (key, setIds) => (jobId) => {
    if (!key) return;

    setIds((previous) => {
      const next = previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId];

      storeIds(key, next);
      return next;
    });
  };

  const toggleSaved = toggleId(savedKey, setSavedIds);
  const toggleTracked = toggleId(trackedKey, setTrackedIds);

  // Search results, or the 6 most recent
  const baseJobs = searched ? jobs : allJobs.slice(0, 6);

  const visibleJobs = baseJobs.filter((job) => {
    if (filter === "Saved") {
      return savedIds.includes(job.id);
    }

    if (filter === "Tracked") {
      return trackedIds.includes(job.id);
    }

    if (filter === "Closing soon") {
      return isClosingSoon(job);
    }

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
                <span className="tk-tag tk-tag-urgent">
                  Closing soon
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className={
              "tk-bookmark" + (isSaved ? " is-active" : "")
            }
            onClick={() => toggleSaved(job.id)}
            aria-pressed={isSaved}
            aria-label={
              isSaved ? "Remove from saved" : "Save internship"
            }
          >
            <BookmarkIcon />
          </button>
        </div>

        {isOpen && (
          <div className="tk-details">
            <p>
              <strong>Description:</strong>{" "}
              {job.description || "Not provided"}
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
              className={
                "tk-btn tk-btn-dark" +
                (isTracked ? " is-active" : "")
              }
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

  const showRecentError = recentError && !searched;

  return (
    <main>
      <div className="tk-page">
        {/* Intro */}
        <section className="tk-hero">
          <h2>
            Find <i>your</i> internship.
          </h2>

          <p>
            Discover internships shared by CUNY students and
            keep track of the ones you apply to.
          </p>
        </section>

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

        {/* Filter chips */}
        <div className="tk-filters">
          {FILTERS.map((name) => (
            <button
              key={name}
              type="button"
              className={
                "tk-chip" + (filter === name ? " is-active" : "")
              }
              onClick={() => setFilter(name)}
              aria-pressed={filter === name}
            >
              {name}
            </button>
          ))}
        </div>

        {error && <p className="tk-message">{error}</p>}

        {/* Stats */}
        <div className="tk-stats">
          <div className="tk-stat">
            <span>Opportunities</span>
            <strong>{allJobs.length}</strong>
          </div>

          <div className="tk-stat">
            <span>Saved</span>
            <strong>{savedIds.length}</strong>
          </div>

          <div className="tk-stat">
            <span>Tracked</span>
            <strong>{trackedIds.length}</strong>
          </div>
        </div>

        {/* Internship list */}
        <section>
          <div className="tk-list-header">
            <h2>
              {searched
                ? `Results for "${lastSearch}"`
                : "Recent internships"}
            </h2>

            {searched ? (
              <button
                type="button"
                className="tk-link"
                onClick={clearSearch}
              >
                ← Back to recent
              </button>
            ) : (
              <Link to="/explore" className="tk-link">
                See all →
              </Link>
            )}
          </div>

          {showRecentError && (
            <p className="tk-message">{recentError}</p>
          )}

          {!showRecentError &&
            !loading &&
            visibleJobs.length === 0 && (
              <p className="tk-message">
                No internships found.
              </p>
            )}

          <div className="tk-list">
            {visibleJobs.map(renderJobCard)}
          </div>
        </section>

        {/* Posting section — Posters only */}
        {isPoster && (
          <section className="tk-post">
            <h2>Found an opportunity?</h2>
            <p>Share it with other students!</p>

            <Link
              to="/post"
              className="tk-btn tk-btn-dark"
            >
              + Post Internship
            </Link>
          </section>
        )}
      </div>
    </main>
  );
};

// ---------- Shared application layout ----------

const TrackersLayout = ({ children }) => {
  return (
    <div>
      <header className="hero-content">
        <h1>Tracker</h1>

        <p>
          Help <br />
          students <br />
          find <br />
          opportunities.
        </p>
      </header>

      <div className="gradient-before-navbar" />

      <div className="navbar-stack">
        <Navbar />
        <div className="gradient-after-navbar" />
      </div>

      {children}
    </div>
  );
};

// ---------- Protected application routes ----------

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
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  const groups = getUserGroups(auth);

  // Block non-Posters from opening the Post page directly
  if (posterOnly && !groups.includes("Poster")) {
    return <Navigate to="/home" replace />;
  }

  // Block non-Admins from opening the Admin page directly
  if (adminOnly && !groups.includes("Admin")) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

// ---------- Page routing ----------

const App = () => {
  return (
    <Routes>
      {/* Public welcome and authentication pages */}
      <Route path="/" element={<Welcome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Main Trackers application */}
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
