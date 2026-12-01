import { useState } from "react";
import { Link } from "react-router-dom";

// Page for sharing internship opportunities
const Post = () => {
  // Post internship states
  const [company, setCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [postedBy, setPostedBy] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [applicationLink, setApplicationLink] = useState("");
  const [posting, setPosting] = useState(false);
  const [postMessage, setPostMessage] = useState("");
  const [postStatus, setPostStatus] = useState("");

  // Check whether the application link is valid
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

  // Reset all form fields
  const resetForm = () => {
    setCompany("");
    setNewRole("");
    setPostedBy("");
    setDeadline("");
    setDescription("");
    setApplicationLink("");
  };

  // Clear the form and submission messages
  const clearForm = () => {
    if (posting) return;

    resetForm();
    setPostMessage("");
    setPostStatus("");
  };

  // Submit a new internship to the backend
  const postInternship = async (event) => {
    event.preventDefault();

    if (posting) return;

    setPostMessage("");
    setPostStatus("");

    // Validate required fields
    if (!company.trim() || !newRole.trim()) {
      setPostStatus("error");
      setPostMessage("Company name and job title are required.");
      return;
    }

    // Validate the application link
    if (
      applicationLink.trim() &&
      !isValidUrl(applicationLink.trim())
    ) {
      setPostStatus("error");
      setPostMessage("Please enter a valid HTTP or HTTPS URL.");
      return;
    }

    // Validate the application deadline
    if (deadline && deadline < getToday()) {
      setPostStatus("error");
      setPostMessage("Application deadline cannot be in the past.");
      return;
    }

    setPosting(true);

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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

      // Check whether the user is logged in
      if (response.status === 401) {
        setPostStatus("error");
        setPostMessage("Please log in to post internships.");
        return;
      }

      // Handle invalid form data
      if (response.status === 400) {
        setPostStatus("error");
        setPostMessage("Invalid internship information.");
        return;
      }

      // Handle other server errors
      if (!response.ok) {
        setPostStatus("error");
        setPostMessage("Unable to post internship. Please try again.");
        return;
      }

      // Display a success message
      setPostStatus("success");
      setPostMessage("Internship posted successfully!");

      // Clear the form after successful submission
      resetForm();

    } catch (err) {
      console.error("Post error:", err);

      setPostStatus("error");
      setPostMessage("Network error. Please check your connection.");

    } finally {
      setPosting(false);
    }
  };

  return (
    <main>
      <section className="post-section">
        <h2>Share an Internship Opportunity</h2>

        <p>
          Found an internship opportunity?
          Share it with other students!
        </p>

        <br />
        <br />

        <form className="post-form" onSubmit={postInternship}>

          {/* Required internship information */}
          <label htmlFor="company">Company Name</label>
          <input
            id="company"
            type="text"
            placeholder="Company Name"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            disabled={posting}
            required
          />

          <br />
          <br />

          <label htmlFor="role">Job Title</label>
          <input
            id="role"
            type="text"
            placeholder="Job Title"
            value={newRole}
            onChange={(event) => setNewRole(event.target.value)}
            disabled={posting}
            required
          />

          <br />
          <br />

          {/* Optional internship information */}
          <label htmlFor="postedBy">Poster (optional)</label>
          <input
            id="postedBy"
            type="text"
            placeholder="Your Name"
            value={postedBy}
            onChange={(event) => setPostedBy(event.target.value)}
            disabled={posting}
          />

          <br />
          <br />

          <label htmlFor="deadline">Application Deadline</label>
          <input
            id="deadline"
            type="date"
            min={getToday()}
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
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
            onChange={(event) => setDescription(event.target.value)}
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
            onChange={(event) => setApplicationLink(event.target.value)}
            disabled={posting}
          />

          {/* Submit the internship */}
          <button
            type="submit"
            disabled={
              posting ||
              !company.trim() ||
              !newRole.trim()
            }
          >
            {posting ? "Posting..." : "Submit Internship"}
          </button>

          {/* Clear all form fields */}
          <button
            type="button"
            onClick={clearForm}
            disabled={posting}
          >
            Clear Form
          </button>

        </form>

        {/* Display the submission result */}
        {postMessage && (
          <p
            role={postStatus === "error" ? "alert" : "status"}
            style={{
              color: postStatus === "success" ? "green" : "red",
            }}
          >
            {postMessage}
          </p>
        )}

        {/* Show the Explore link after a successful post */}
        {postStatus === "success" && (
          <Link to="/explore">
            View Internships
          </Link>
        )}

      </section>
    </main>
  );
};

export default Post;