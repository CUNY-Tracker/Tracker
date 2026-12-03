
import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";

const Admin = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  // Load every internship for Admin moderation
  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    const fetchJobs = async () => {
      try {
        const response = await fetch("/api/jobs/admin/all", {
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

        setJobs(data);
        setError("");
      } catch (err) {
        console.error("Admin fetch error:", err);
        setError("Unable to load internship listings.");
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, [accessToken]);

  // Admin can remove any internship
  const handleDelete = async (job) => {
    const confirmed = window.confirm(
      `Remove "${job.role}" at ${job.company}?`
    );

    if (!confirmed) return;

    setDeletingId(job.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/jobs/admin/${job.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to remove internship");
      }

      setJobs((previous) =>
        previous.filter((item) => item.id !== job.id)
      );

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
          <p>
            Review and manage internship listings
            across Trackers.
          </p>
        </section>

        <section>
          <div className="tk-list-header">
            <h2>All Internship Listings</h2>
            <p>{jobs.length} listings</p>
          </div>

          {loading && (
            <p className="tk-message">
              Loading internships...
            </p>
          )}

          {error && (
            <p className="tk-message" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="tk-message" role="status">
              {message}
            </p>
          )}

          {!loading && !error && jobs.length === 0 && (
            <p className="tk-message">
              No internships have been posted yet.
            </p>
          )}

          <div className="tk-list">
            {jobs.map((job) => (
              <article className="tk-card" key={job.id}>
                <div className="tk-card-top">
                  <div
                    className="tk-logo"
                    aria-hidden="true"
                  >
                    {(job.company || "?")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="tk-card-info">
                    <h3>{job.role}</h3>
                    <p className="tk-company">
                      {job.company}
                    </p>
                    <p>
                      Posted by:{" "}
                      {job.postedBy || "Unknown"}
                    </p>
                    <p>
                      Listing ID: {job.id}
                    </p>
                  </div>
                </div>

                <div className="tk-details">
                  <p>
                    <strong>Description:</strong>{" "}
                    {job.description || "Not provided"}
                  </p>

                  <p>
                    <strong>Deadline:</strong>{" "}
                    {job.deadline || "Not specified"}
                  </p>

                  <p>
                    <strong>Owner ID:</strong>{" "}
                    {job.ownerId || "Legacy listing"}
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
                  <span className="tk-posted">
                    Internship #{job.id}
                  </span>

                  <button
                    type="button"
                    className="tk-btn tk-btn-dark"
                    onClick={() => handleDelete(job)}
                    disabled={deletingId !== null}
                  >
                    {deletingId === job.id
                      ? "Removing..."
                      : "Remove Listing"}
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
