
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import "./Post.css";

const Post = () => {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  // Internship form
  const [company, setCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [postedBy, setPostedBy] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [applicationLink, setApplicationLink] = useState("");

  const [posting, setPosting] = useState(false);
  const [postMessage, setPostMessage] = useState("");
  const [postStatus, setPostStatus] = useState("");

  // My Listings
  const [myListings, setMyListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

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

  const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatDeadline = (value) => {
    if (!value) return "No deadline";

    const date = new Date(
      `${String(value).slice(0, 10)}T12:00:00`
    );

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Load internships belonging to this poster
  const loadMyListings = async () => {
    if (!accessToken) return;

    setLoadingListings(true);
    setListingsError("");

    try {
      const response = await fetch("/api/jobs/mine", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load your internships");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid response from backend");
      }

      setMyListings(data);
    } catch (err) {
      console.error("My Listings error:", err);
      setListingsError(
        "Unable to load your internships. Please try again."
      );
    } finally {
      setLoadingListings(false);
    }
  };

  // Load listings when the page opens
  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    const fetchListings = async () => {
      setLoadingListings(true);
      setListingsError("");

      try {
        const response = await fetch("/api/jobs/mine", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to load your internships");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid response from backend");
        }

        if (!cancelled) {
          setMyListings(data);
        }
      } catch (err) {
        console.error("My Listings error:", err);

        if (!cancelled) {
          setListingsError(
            "Unable to load your internships. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingListings(false);
        }
      }
    };

    fetchListings();

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const resetForm = () => {
    setCompany("");
    setNewRole("");
    setPostedBy("");
    setDeadline("");
    setDescription("");
    setApplicationLink("");
    setEditingId(null);
  };

  const clearForm = () => {
    if (posting) return;

    resetForm();
    setPostMessage("");
    setPostStatus("");
  };

  // Load listing into form for editing
  const editListing = (job) => {
    if (posting) return;

    setEditingId(job.id);
    setCompany(job.company || "");
    setNewRole(job.role || "");
    setPostedBy(job.postedBy || "");
    setDeadline(
      job.deadline
        ? String(job.deadline).slice(0, 10)
        : ""
    );
    setDescription(job.description || "");
    setApplicationLink(job.applicationLink || "");

    setPostMessage("");
    setPostStatus("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Create or update internship
  const postInternship = async (event) => {
    event.preventDefault();

    if (posting) return;

    setPostMessage("");
    setPostStatus("");

    if (!accessToken) {
      setPostStatus("error");
      setPostMessage(
        "Please log in to manage internships."
      );
      return;
    }

    if (!company.trim() || !newRole.trim()) {
      setPostStatus("error");
      setPostMessage(
        "Company name and job title are required."
      );
      return;
    }

    if (
      applicationLink.trim() &&
      !isValidUrl(applicationLink.trim())
    ) {
      setPostStatus("error");
      setPostMessage(
        "Please enter a valid HTTP or HTTPS URL."
      );
      return;
    }

    if (deadline && deadline < getToday()) {
      setPostStatus("error");
      setPostMessage(
        "Application deadline cannot be in the past."
      );
      return;
    }

    setPosting(true);

    try {
      const isEditing = editingId !== null;

      const endpoint = isEditing
        ? `/api/jobs/${editingId}`
        : "/api/jobs";

      const response = await fetch(endpoint, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          company: company.trim(),
          role: newRole.trim(),
          postedBy: postedBy.trim() || "student",
          deadline: deadline || null,
          description: description.trim() || null,
          applicationLink: applicationLink.trim() || null,
        }),
      });

      if (response.status === 401) {
        setPostStatus("error");
        setPostMessage(
          "Please log in to manage internships."
        );
        return;
      }

      if (response.status === 403) {
        setPostStatus("error");
        setPostMessage(
          "You do not have permission to modify this internship."
        );
        return;
      }

      if (response.status === 400) {
        setPostStatus("error");
        setPostMessage("Invalid internship information.");
        return;
      }

      if (response.status === 404) {
        setPostStatus("error");
        setPostMessage(
          "This internship could not be found."
        );
        return;
      }

      if (!response.ok) {
        setPostStatus("error");
        setPostMessage(
          "Unable to save internship. Please try again."
        );
        return;
      }

      setPostStatus("success");
      setPostMessage(
        isEditing
          ? "Internship updated successfully!"
          : "Internship posted successfully!"
      );

      resetForm();
      await loadMyListings();
    } catch (err) {
      console.error("Post error:", err);
      setPostStatus("error");
      setPostMessage(
        "Network error. Please check your connection."
      );
    } finally {
      setPosting(false);
    }
  };

  // Delete an internship
  const deleteListing = async (job) => {
    if (posting || deletingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.role}" at ${job.company}?`
    );

    if (!confirmed) return;

    setDeletingId(job.id);
    setListingsError("");
    setPostMessage("");
    setPostStatus("");

    try {
      const response = await fetch(
        `/api/jobs/${job.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to delete internship");
      }

      if (editingId === job.id) {
        resetForm();
      }

      setPostStatus("success");
      setPostMessage(
        "Internship deleted successfully!"
      );

      await loadMyListings();
    } catch (err) {
      console.error("Delete error:", err);
      setListingsError(
        "Unable to delete internship. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="post-page">
      <header className="post-hero">
        <h1>
          {editingId !== null
            ? "Edit Internship Opportunity"
            : "Share an Internship Opportunity"}
        </h1>
        <p>
          {editingId !== null
            ? "Update the details of your internship listing."
            : "Found an internship opportunity? Share it with other students!"}
        </p>
      </header>

      <section className="post-form-card">
        <div className="post-card-heading">
          <div>
            <h2>
              {editingId !== null
                ? "Edit internship details"
                : "Internship details"}
            </h2>
            <p>
              Fill in the information below to share
              this opportunity.
            </p>
          </div>
          <span className="post-required-note">
            * Required fields
          </span>
        </div>

        <form
          className="post-form"
          onSubmit={postInternship}
        >
          <div className="post-form-grid">
            <div className="post-field">
              <label htmlFor="company">
                Company Name <span>*</span>
              </label>
              <input
                id="company"
                type="text"
                placeholder="e.g. Google"
                value={company}
                onChange={(event) =>
                  setCompany(event.target.value)
                }
                disabled={posting}
                required
              />
            </div>

            <div className="post-field">
              <label htmlFor="role">
                Job Title <span>*</span>
              </label>
              <input
                id="role"
                type="text"
                placeholder="e.g. Software Engineer Intern"
                value={newRole}
                onChange={(event) =>
                  setNewRole(event.target.value)
                }
                disabled={posting}
                required
              />
            </div>

            <div className="post-field">
              <label htmlFor="postedBy">
                Poster <span className="post-optional">
                  (optional)
                </span>
              </label>
              <input
                id="postedBy"
                type="text"
                placeholder="Your name"
                value={postedBy}
                onChange={(event) =>
                  setPostedBy(event.target.value)
                }
                disabled={posting}
              />
            </div>

            <div className="post-field">
              <label htmlFor="deadline">
                Application Deadline
                <span className="post-optional">
                  (optional)
                </span>
              </label>
              <input
                id="deadline"
                type="date"
                min={
                  editingId !== null
                    ? undefined
                    : getToday()
                }
                value={deadline}
                onChange={(event) =>
                  setDeadline(event.target.value)
                }
                disabled={posting}
              />
            </div>

            <div className="post-field post-field-full">
              <label htmlFor="description">
                Job Description
                <span className="post-optional">
                  (optional)
                </span>
              </label>
              <textarea
                id="description"
                placeholder="Describe the internship, responsibilities, qualifications, or anything students should know..."
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                disabled={posting}
                rows={5}
              />
            </div>

            <div className="post-field post-field-full">
              <label htmlFor="applicationLink">
                Application Link
                <span className="post-optional">
                  (optional)
                </span>
              </label>
              <input
                id="applicationLink"
                type="url"
                placeholder="https://example.com/careers"
                value={applicationLink}
                onChange={(event) =>
                  setApplicationLink(event.target.value)
                }
                disabled={posting}
              />
            </div>
          </div>

          <div className="post-form-footer">
            <button
              type="button"
              className="post-btn post-btn-secondary"
              onClick={clearForm}
              disabled={posting}
            >
              {editingId !== null
                ? "Cancel Editing"
                : "Clear Form"}
            </button>

            <button
              type="submit"
              className="post-btn post-btn-primary"
              disabled={
                posting ||
                !company.trim() ||
                !newRole.trim()
              }
            >
              {posting
                ? "Saving..."
                : editingId !== null
                  ? "Update Internship"
                  : "Submit Internship"}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>

        {postMessage && (
          <div
            className={`post-feedback ${
              postStatus === "success"
                ? "post-feedback-success"
                : "post-feedback-error"
            }`}
            role={
              postStatus === "error"
                ? "alert"
                : "status"
            }
          >
            {postMessage}

            {postStatus === "success" && (
              <Link to="/explore">
                View Internships →
              </Link>
            )}
          </div>
        )}
      </section>

      <section className="post-listings-section">
        <div className="post-listings-heading">
          <div>
            <h2>My Listings</h2>
            <p>
              View, edit, or delete the internships
              you've shared.
            </p>
          </div>

          <span className="post-listings-count">
            {myListings.length}{" "}
            {myListings.length === 1
              ? "listing"
              : "listings"}
          </span>
        </div>

        {loadingListings && (
          <div className="post-listings-message">
            Loading your internships...
          </div>
        )}

        {listingsError && (
          <div
            className="post-listings-message post-listings-error"
            role="alert"
          >
            <p>{listingsError}</p>
            <button
              type="button"
              className="post-btn post-btn-secondary"
              onClick={loadMyListings}
            >
              Retry
            </button>
          </div>
        )}

        {!loadingListings &&
          !listingsError &&
          myListings.length === 0 && (
            <div className="post-empty">
              <div className="post-empty-icon">
                <svg
                  width="27"
                  height="27"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="3"
                    width="16"
                    height="18"
                    rx="2"
                  />
                  <path d="M8 8h8M8 12h8M8 16h5" />
                </svg>
              </div>
              <h3>No internships posted yet</h3>
              <p>
                Once you share an internship,
                it will appear here.
              </p>
            </div>
          )}

        {!loadingListings &&
          myListings.length > 0 && (
            <div className="post-listings">
              {myListings.map((job) => (
                <article
                  key={job.id}
                  className="post-listing-card"
                >
                  <div className="post-listing-top">
                    <div className="post-listing-logo">
                      {job.company
                        ? job.company.charAt(0).toUpperCase()
                        : "I"}
                    </div>

                    <div className="post-listing-info">
                      <h3>{job.role}</h3>
                      <p>{job.company}</p>
                    </div>

                    <span className="post-listing-badge">
                      Internship
                    </span>
                  </div>

                  <div className="post-listing-meta">
                    <span>
                      Posted by:{" "}
                      {job.postedBy || "student"}
                    </span>

                    {job.deadline && (
                      <span>
                        Deadline:{" "}
                        {formatDeadline(job.deadline)}
                      </span>
                    )}
                  </div>

                  {job.description && (
                    <p className="post-listing-description">
                      {job.description}
                    </p>
                  )}

                  {job.applicationLink &&
                    isValidUrl(job.applicationLink) && (
                      <a
                        className="post-listing-link"
                        href={job.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Application Link ↗
                      </a>
                    )}

                  <div className="post-listing-actions">
                    <button
                      type="button"
                      className="post-btn post-btn-secondary"
                      onClick={() => editListing(job)}
                      disabled={
                        posting ||
                        deletingId !== null
                      }
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="post-btn post-btn-delete"
                      onClick={() => deleteListing(job)}
                      disabled={
                        posting ||
                        deletingId !== null
                      }
                    >
                      {deletingId === job.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
      </section>
    </main>
  );
};

export default Post;
