
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "react-oidc-context";

// Page for sharing and managing internship opportunities
const Post = () => {
  // AWS Cognito authentication
  const auth = useAuth();
  const accessToken = auth.user?.access_token;

  // Internship form states
  const [company, setCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [postedBy, setPostedBy] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [applicationLink, setApplicationLink] = useState("");

  const [posting, setPosting] = useState(false);
  const [postMessage, setPostMessage] = useState("");
  const [postStatus, setPostStatus] = useState("");

  // My Listings states
  const [myListings, setMyListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Check whether an application link is valid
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

  // Get today's date in YYYY-MM-DD format
  const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Load internships belonging to this Poster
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

  // Load My Listings when the page opens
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

  // Reset all form fields
  const resetForm = () => {
    setCompany("");
    setNewRole("");
    setPostedBy("");
    setDeadline("");
    setDescription("");
    setApplicationLink("");
    setEditingId(null);
  };

  // Clear the form and submission messages
  const clearForm = () => {
    if (posting) return;

    resetForm();
    setPostMessage("");
    setPostStatus("");
  };

  // Load a listing into the form for editing
  const editListing = (job) => {
    if (posting) return;

    setEditingId(job.id);
    setCompany(job.company || "");
    setNewRole(job.role || "");
    setPostedBy(job.postedBy || "");
    setDeadline(job.deadline || "");
    setDescription(job.description || "");
    setApplicationLink(job.applicationLink || "");

    setPostMessage("");
    setPostStatus("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Create a new internship or update an existing one
  const postInternship = async (event) => {
    event.preventDefault();

    if (posting) return;

    setPostMessage("");
    setPostStatus("");

    if (!accessToken) {
      setPostStatus("error");
      setPostMessage("Please log in to manage internships.");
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
        setPostMessage(
          "Invalid internship information."
        );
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

      // Refresh My Listings after creating or editing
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

  // Delete an internship owned by this Poster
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

      // If the deleted listing was being edited, clear the form
      if (editingId === job.id) {
        resetForm();
      }

      setPostStatus("success");
      setPostMessage(
        "Internship deleted successfully!"
      );

      // Refresh My Listings after deleting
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
    <main>
      <section className="post-section">
        <h2>
          {editingId !== null
            ? "Edit Internship Opportunity"
            : "Share an Internship Opportunity"}
        </h2>

        <p>
          {editingId !== null
            ? "Update the details of your internship listing."
            : "Found an internship opportunity? Share it with other students!"}
        </p>

        <br />
        <br />

        <form
          className="post-form"
          onSubmit={postInternship}
        >
          {/* Required internship information */}
          <label htmlFor="company">
            Company Name
          </label>

          <input
            id="company"
            type="text"
            placeholder="Company Name"
            value={company}
            onChange={(event) =>
              setCompany(event.target.value)
            }
            disabled={posting}
            required
          />

          <br />
          <br />

          <label htmlFor="role">
            Job Title
          </label>

          <input
            id="role"
            type="text"
            placeholder="Job Title"
            value={newRole}
            onChange={(event) =>
              setNewRole(event.target.value)
            }
            disabled={posting}
            required
          />

          <br />
          <br />

          {/* Optional internship information */}
          <label htmlFor="postedBy">
            Poster (optional)
          </label>

          <input
            id="postedBy"
            type="text"
            placeholder="Your Name"
            value={postedBy}
            onChange={(event) =>
              setPostedBy(event.target.value)
            }
            disabled={posting}
          />

          <br />
          <br />

          <label htmlFor="deadline">
            Application Deadline
          </label>

          <input
            id="deadline"
            type="date"
            min={editingId !== null ? undefined : getToday()}
            value={deadline}
            onChange={(event) =>
              setDeadline(event.target.value)
            }
            disabled={posting}
          />

          <br />
          <br />

          <label htmlFor="description">
            Job Description (optional)
          </label>

          <input
            id="description"
            type="text"
            placeholder="Job Description"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            disabled={posting}
          />

          <br />
          <br />

          <label htmlFor="applicationLink">
            Application Link (optional)
          </label>

          <input
            id="applicationLink"
            type="url"
            placeholder="https://example.com"
            value={applicationLink}
            onChange={(event) =>
              setApplicationLink(event.target.value)
            }
            disabled={posting}
          />

          {/* Submit or update internship */}
          <button
            type="submit"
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
          </button>

          {/* Clear form or cancel editing */}
          <button
            type="button"
            onClick={clearForm}
            disabled={posting}
          >
            {editingId !== null
              ? "Cancel Editing"
              : "Clear Form"}
          </button>
        </form>

        {/* Submission result */}
        {postMessage && (
          <p
            role={
              postStatus === "error"
                ? "alert"
                : "status"
            }
            style={{
              color:
                postStatus === "success"
                  ? "green"
                  : "red",
            }}
          >
            {postMessage}
          </p>
        )}

        {/* Explore link after successful action */}
        {postStatus === "success" && (
          <Link to="/explore">
            View Internships
          </Link>
        )}
      </section>

      {/* My Listings section */}
      <section className="post-section">
        <h2>My Listings</h2>

        <p>
          View, edit, or delete the internships
          you've shared.
        </p>

        {loadingListings && (
          <p>Loading your internships...</p>
        )}

        {listingsError && (
          <p role="alert" style={{ color: "red" }}>
            {listingsError}
          </p>
        )}

        {!loadingListings &&
          !listingsError &&
          myListings.length === 0 && (
            <p>
              You haven't posted any internships yet.
            </p>
          )}

        {!loadingListings &&
          myListings.map((job) => (
            <div
              key={job.id}
              className="tk-card"
              style={{ marginTop: "20px" }}
            >
              <h3>{job.role}</h3>

              <p>
                <strong>Company:</strong>{" "}
                {job.company}
              </p>

              <p>
                <strong>Posted by:</strong>{" "}
                {job.postedBy || "student"}
              </p>

              {job.deadline && (
                <p>
                  <strong>Deadline:</strong>{" "}
                  {job.deadline}
                </p>
              )}

              {job.description && (
                <p>
                  <strong>Description:</strong>{" "}
                  {job.description}
                </p>
              )}

              {job.applicationLink && (
                <p>
                  <a
                    href={job.applicationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Application Link
                  </a>
                </p>
              )}

              <div className="tk-actions">
                <button
                  type="button"
                  className="tk-btn tk-btn-outline"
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
                  className="tk-btn tk-btn-dark"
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
            </div>
          ))}
      </section>
    </main>
  );
};

export default Post;
