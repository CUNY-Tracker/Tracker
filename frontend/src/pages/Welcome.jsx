
import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import "./Welcome.css";

const applications = [
  {
    company: "NYC Parks",
    role: "Data Analytics Intern",
    date: "Mar 15",
    status: "Interview",
    isNew: true,
  },
  {
    company: "Con Edison",
    role: "Engineering Intern",
    date: "Mar 14",
    status: "Applied",
  },
  {
    company: "NYC Health + Hospitals",
    role: "Marketing Intern",
    date: "Mar 12",
    status: "Completed",
  },
];

const FootprintsIcon = () => (
  <svg
    width="21"
    height="21"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M7.4 2.1c1.6 0 2.8 1.6 2.8 3.8 0 2.3-1.3 4.1-3 4.1-1.8 0-3.1-1.7-3.1-4S5.7 2.1 7.4 2.1ZM5.9 11.2c1.8 0 3.2 1.4 3.2 3.2v1.5c0 1.6-1.2 2.8-2.8 2.8s-2.8-1.2-2.8-2.8v-1.5c0-1.8 1-3.2 2.4-3.2ZM16.7 5.4c1.7 0 2.9 1.8 2.9 4s-1.3 4-3.1 4c-1.7 0-3-1.8-3-4 0-2.3 1.4-4 3.2-4ZM18.1 14.5c1.5 0 2.4 1.4 2.4 3.2v1.5c0 1.6-1.2 2.8-2.8 2.8s-2.8-1.2-2.8-2.8v-1.5c0-1.8 1.4-3.2 3.2-3.2Z" />
  </svg>
);

const CalendarIcon = () => (
  <svg
    width="23"
    height="23"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M7 3v4M17 3v4M3 10h18" />
  </svg>
);

const ClockIcon = () => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const TargetIcon = () => (
  <svg
    className="welcome-target-icon"
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="13" r="9" />
    <circle cx="11" cy="13" r="5.5" />
    <circle cx="11" cy="13" r="2" />
    <path d="M11 13 20 4" />
    <path d="M16 4h4v4" />
  </svg>
);

const StatusIcon = ({ status }) => {
  if (status === "Interview") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m12 2 3.1 6.3 7 1-5.1 5 .9 7-5.9-3.2-5.9 3.2.9-7-5.1-5 7-1L12 2Z" />
      </svg>
    );
  }

  if (status === "Applied") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 11.2V12a8 8 0 1 1-4.8-7.3" />
      <path d="m8.5 11.5 3.5 3.5L21 6" />
    </svg>
  );
};

const Welcome = () => {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleLoginComplete = () => {
      navigate("/home", { replace: true });
    };

    window.addEventListener(
      "trackers-login-complete",
      handleLoginComplete
    );

    return () => {
      window.removeEventListener(
        "trackers-login-complete",
        handleLoginComplete
      );
    };
  }, [navigate]);

  if (auth.isLoading) {
    return <p>Checking login status...</p>;
  }

  if (auth.isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <main className="welcome-page">
      <nav className="welcome-nav">
        <Link to="/" className="welcome-logo">
        Trackers <span style={{ color: "#2d349a", fontWeight: 500 }}>for CUNY</span>
        </Link>

        <Link to="/login" className="welcome-nav-login">
          Log In
        </Link>
      </nav>

      <section className="welcome-hero">
        <div className="welcome-copy">
          <div className="welcome-journey-pill">
            <FootprintsIcon />
            <span>Made by CUNY students, for CUNY students</span>
          </div>

          <h1 className="welcome-title">
            <span>WELCOME TO</span>
            <em>TRACKERS</em>
          </h1>

          <p className="welcome-description">
            Find internships shared by students across CUNY, keep every
            application and deadline in one place, and help your classmates land theirs.
          </p>

          <div className="welcome-choices">
            <Link
              to="/register?role=student"
              className="welcome-cta welcome-cta-primary"
            >
              <span>Find Internships</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              to="/register?role=poster"
              className="welcome-cta welcome-cta-secondary"
            >
              <span>Post Internships</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <p className="welcome-signin">
            Already have an account?{" "}
            <Link to="/login">Log In</Link>
          </p>

          <div className="welcome-benefits">
            <div>
              <TargetIcon />
              Internships shared by CUNY students
            </div>
            <div>
              <TargetIcon />
              Track every application and deadline
            </div>
            <div>
              <TargetIcon />
              Open to students from every CUNY campus
            </div>
          </div>
        </div>

        <div className="welcome-showcase">
          <div className="welcome-racetrack" aria-hidden="true" />

          <section
            className="welcome-dashboard"
            aria-label="Example recent applications"
          >
            <header className="welcome-dashboard-heading">
              <h2>
                <CalendarIcon />
                Recent Applications
              </h2>

              <span className="welcome-period">
                <ClockIcon />
                Most recent
              </span>
            </header>

            <div className="welcome-application-list">
              {applications.map((app) => (
                <article
                  className="welcome-application"
                  key={app.company}
                >
                  <div className="welcome-application-row">
                    <div className="welcome-company-line">
                      <h3>{app.company}</h3>
                      {app.isNew && (
                        <span className="welcome-new">New</span>
                      )}
                    </div>

                    <span className="welcome-app-date">
                      {app.date}
                    </span>
                  </div>

                  <p className="welcome-application-role">
                    {app.role}
                  </p>

                  <div
                    className={`welcome-status welcome-status-${app.status.toLowerCase()}`}
                  >
                    <StatusIcon status={app.status} />
                    <span>{app.status}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="welcome-summary">
            <div>
              <strong>24</strong>
              <span>Applied</span>
            </div>
            <div>
              <strong>8</strong>
              <span>In Progress</span>
            </div>
            <div>
              <strong>6</strong>
              <span>Completed</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Welcome;
