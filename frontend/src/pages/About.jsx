import { Link } from "react-router-dom";
import "./About.css";

// Team members: edit names and roles here
const team = [
  { name: "Mariia Nikisheva", role: "Backend & AWS deployment" },
  { name: "Zhiling Chen", role: "Frontend & search features" },
  { name: "Sasha Powell", role: "UI design & login" },
  { name: "Alex Kobakhidze", role: "Cloud setup & Terraform" },
];

const steps = [
  {
    number: "1",
    title: "Find",
    text: "Browse internships shared by students from every CUNY campus.",
  },
  {
    number: "2",
    title: "Track",
    text: "Save the ones you like and keep every deadline in one place.",
  },
  {
    number: "3",
    title: "Share",
    text: "Found an opportunity? Post it so your classmates can apply too.",
  },
];

const About = () => {
  return (
    <main className="about-page">
      <section className="about-hero">
        <p className="about-eyebrow">About Trackers</p>
        <h1>Made by CUNY students, for CUNY students.</h1>
        <p className="about-lead">
          Getting real experience is hard when you don't know where to look.
          Trackers puts internships shared by CUNY students in one place, so
          nobody misses an opportunity.
        </p>
      </section>

      <section className="about-section">
        <h2>Our mission</h2>
        <p>
          Every CUNY student deserves a fair shot at the industry they're
          passionate about. We believe that when students share what they find,
          everyone grows together.
        </p>
      </section>

      <section className="about-section">
        <h2>How it works</h2>
        <div className="about-steps">
          {steps.map((step) => (
            <div className="about-step" key={step.number}>
              <span className="about-step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-section">
        <h2>Meet the team</h2>
        <div className="about-team">
          {team.map((person) => (
            <div className="about-person" key={person.name}>
              <div className="about-avatar">
                {person.name.charAt(0)}
              </div>
              <h3>{person.name}</h3>
              <p>{person.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-cta">
        <h2>Ready to find your next internship?</h2>
        <div className="about-cta-buttons">
          <Link to="/explore" className="about-btn about-btn-primary">
            Explore internships →
          </Link>
          <Link to="/post" className="about-btn about-btn-secondary">
            Post an internship
          </Link>
        </div>
      </section>
    </main>
  );
};

export default About;
