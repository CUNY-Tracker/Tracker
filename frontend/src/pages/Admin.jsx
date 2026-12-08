import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

const Admin = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  const [jobs, setJobs] = useState([]);
  const [completedToken, setCompletedToken] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  // Check whether the current request has finished
  const loading = Boolean(accessToken) && completedToken !== accessToken;

  const visibleJobs = accessToken && !loading ? jobs : [];

  // Load every internship for Admin moderation
  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs/admin/all", {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load Admin listings");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid response from backend");
        }

        if (controller.signal.aborted) return;

        setJobs(data);
        setError("");
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Admin fetch error:", err);
        setJobs([]);
        setError("Unable to load internship listings.");
      } finally {
        if (!controller.signal.aborted) {
          setCompletedToken(accessToken);
        }
      }
    };

    fetchJobs();

    return () => controller.abort();
  }, [accessToken]);

  // Admin can remove any internship
  const handleDelete = async (job) => {
    if (!accessToken || deletingId !== null || loading) return;

    const confirmed = window.confirm(`Remove "${job.role}" at ${job.company}?`);

    if (!confirmed) return;

    setDeletingId(job.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/jobs/admin/${job.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to remove internship");
      }

      setJobs((previous) => previous.filter((item) => item.id !== job.id));

      setMessage("Internship removed successfully.");
    } catch (err) {
      console.error("Admin delete error:", err);
      setError("Unable to remove this internship.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main>
      <div className="tk-page">
        <section className="tk-hero">
          <h2>Admin Dashboard</h2>
          <p>Review and manage internship listings across Trackers.</p>
        </section>

        <section>
          <div className="tk-list-header">
            <h2>All Internship Listings</h2>
            <p>{visibleJobs.length} listings</p>
          </div>

          {loading && <p className="tk-message">Loading internships...</p>}

          {!accessToken && (
            <p className="tk-message">
              Please log in to access the Admin Dashboard.
            </p>
          )}

          {accessToken && !loading && error && (
            <p className="tk-message" role="alert">
              {error}
            </p>
          )}

          {accessToken && !loading && message && (
            <p className="tk-message" role="status">
              {message}
            </p>
          )}

          {accessToken && !loading && !error && visibleJobs.length === 0 && (
            <p className="tk-message">No internships have been posted yet.</p>
          )}

          <div className="tk-list">
            {visibleJobs.map((job) => (
              <article className="tk-card" key={job.id}>
                <div className="tk-card-top">
                  <div className="tk-logo" aria-hidden="true">
                    {(job.company || "?").charAt(0).toUpperCase()}
                  </div>

                  <div className="tk-card-info">
                    <h3>{job.role}</h3>
                    <p className="tk-company">{job.company}</p>
                    <p>Posted by: {job.postedBy || "Unknown"}</p>
                    <p>Listing ID: {job.id}</p>
                  </div>
                </div>

                <div className="tk-details">
                  <p>
                    <strong>Description:</strong>{" "}
                    {job.description || "Not provided"}
                  </p>

                  <p>
                    <strong>Deadline:</strong> {job.deadline || "Not specified"}
                  </p>

                  <p>
                    <strong>Owner ID:</strong> {job.ownerId || "Legacy listing"}
                  </p>

                  {job.applicationLink && (
                    <p>
                      <a
                        href={job.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Application link
                      </a>
                    </p>
                  )}
                </div>

                <div className="tk-card-bottom">
                  <span className="tk-posted">Internship #{job.id}</span>

                  <button
                    type="button"
                    className="tk-btn tk-btn-dark"
                    onClick={() => handleDelete(job)}
                    disabled={deletingId !== null || loading}
                  >
                    {deletingId === job.id ? "Removing..." : "Remove Listing"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default Admin;
