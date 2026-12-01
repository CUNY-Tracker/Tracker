import { useState } from "react";
import invertlogo from "../assets/trackers_inverted_logo.png";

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

  // Submit a new internship to the backend
  const postInternship = async (event) => {
    event.preventDefault();

    if (!company.trim() || !newRole.trim() || posting) return;

    setPosting(true);
    setPostMessage("");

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

      if (!response.ok) {
        throw new Error("Failed to post internship");
      }

      setPostMessage("Internship posted successfully!");

      // Clear the form after submission
      setCompany("");
      setNewRole("");
      setPostedBy("");
      setDeadline("");
      setDescription("");
      setApplicationLink("");
    } catch (err) {
      console.error("Post error:", err);
      setPostMessage("Failed to post internship. Please try again.");
    } finally {
      setPosting(false);
    }
  };

return (
  <main>
          <h2>
            CUNY students deserve a chance to show off their skills.
          </h2>
          <br/>
          <h2 className="about-text">
            At Tracker, we understand that it is incredibly difficult for CUNY <br/>
            students to gain hands-on experience in industries that they're  <br/> 
            passionate in. That's why we have created a platform that allows <br/>
            students to view opportunities posted by other students. <br/><br/>
            We believe that by sharing these opportunities, we can help each other grow and succeed. <br/>
          </h2>
          <br/>
          <img className="logo" src={invertlogo} alt="Tracker logo" />
          <br/>
          <h1>Meet the Team!</h1>
          <br/>
  </main>
);
};

export default Post;