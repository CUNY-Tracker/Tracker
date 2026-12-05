
import { useEffect, useRef } from "react";
import "./About.css";

const teamMembers = [
  { name: "Sasha", initial: "S" },
  { name: "Mariia", initial: "M" },
  { name: "Zhiling", initial: "Z" },
  { name: "Alexander", initial: "A" },
];

function AnimatedWords({ children }) {
  return (
    <span className="trackers-about-fill">
      {children.trim().split(/\s+/).map((word, index) => (
        <span className="trackers-about-word" key={index}>
          {word}{" "}
        </span>
      ))}
    </span>
  );
}

export default function About() {
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      page.classList.add("trackers-about-reduced");
      return;
    }

    let frame = null;
    let teamAnimationStarted = false;
    const teamTimers = [];

    const update = () => {
      const viewportHeight = window.innerHeight;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - viewportHeight
      );

      const atBottom = window.scrollY >= maxScroll - 4;

      // Reveal mission and team text as they enter the screen.
      page.querySelectorAll(".trackers-about-rise").forEach((element) => {
        if (element.getBoundingClientRect().top < viewportHeight - 60) {
          element.classList.add("is-visible");
        }
      });

      // Fill words progressively while scrolling.
      page.querySelectorAll(".trackers-about-fill").forEach((element) => {
        const rect = element.getBoundingClientRect();

        const start = viewportHeight * 0.95;
        const finish = viewportHeight * 0.65;

        const progress = Math.max(
          0,
          Math.min(1, (start - rect.top) / (start - finish))
        );

        const words = element.querySelectorAll(".trackers-about-word");

        const count = Math.ceil(
          (atBottom ? 1 : progress) * words.length
        );

        words.forEach((word, index) => {
          word.classList.toggle("is-filled", index < count);
        });
      });

      // Trigger developer cards only when the cards themselves
      // are clearly inside the viewport.
      const grid = page.querySelector(".trackers-about-team-grid");

      if (grid && !teamAnimationStarted) {
        const rect = grid.getBoundingClientRect();

        const visibleHeight = Math.max(
          0,
          Math.min(rect.bottom, viewportHeight) -
            Math.max(rect.top, 0)
        );

        const visibleFraction =
          rect.height > 0 ? visibleHeight / rect.height : 0;

        if (visibleFraction >= 0.35 || atBottom) {
          teamAnimationStarted = true;

          grid.querySelectorAll(".trackers-about-card").forEach(
            (card, index) => {
              const timer = window.setTimeout(() => {
                card.classList.add("is-visible");
              }, index * 180);

              teamTimers.push(timer);
            }
          );
        }
      }

      frame = null;
    };

    const scheduleUpdate = () => {
      if (frame === null) {
        frame = requestAnimationFrame(update);
      }
    };

    window.addEventListener("scroll", scheduleUpdate, {
      passive: true,
    });

    window.addEventListener("resize", scheduleUpdate);

    update();

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      teamTimers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  return (
    <main className="trackers-about" ref={pageRef}>
      {/* INTRODUCTION */}
      <section className="trackers-about-hero">
        <div className="trackers-about-hero-content">
          <div className="trackers-about-intro">
            <h1>
              CUNY students deserve a chance to show off their skills.
            </h1>

            <p>
              Trackers helps CUNY students discover and share internship
              opportunities with one another.
            </p>
          </div>

          <div className="trackers-about-logo" aria-label="Trackers">
            <span aria-hidden="true">T</span>
          </div>
        </div>
      </section>

      {/* MISSION */}
      <section className="trackers-about-mission">
        <div className="trackers-about-section-content trackers-about-rise">
          <div className="trackers-about-label">OUR MISSION</div>

          <h2>
            <AnimatedWords>
              Opportunity should be easier to find.
            </AnimatedWords>
          </h2>

          <p>
            <AnimatedWords>
              At Trackers, we understand how difficult it can be for CUNY
              students to gain hands-on experience in industries they're
              passionate about.
            </AnimatedWords>
          </p>

          <p>
            <AnimatedWords>
              That's why we created a platform where students can discover
              opportunities shared by other students. We believe that by
              sharing these opportunities, we can help each other grow and
              succeed.
            </AnimatedWords>
          </p>
        </div>
      </section>

      {/* MEET THE TEAM */}
      <section className="trackers-about-team">
        <div className="trackers-about-section-content trackers-about-rise">
          <div className="trackers-about-label">
            THE PEOPLE BEHIND TRACKERS
          </div>

          <h2>
            <AnimatedWords>Meet the Team</AnimatedWords>
          </h2>

          <p>
            <AnimatedWords>
              Meet the developers behind Trackers.
            </AnimatedWords>
          </p>

          <div className="trackers-about-team-grid">
            {teamMembers.map((member) => (
              <article
                className="trackers-about-card"
                key={member.name}
              >
                <div className="trackers-about-avatar">
                  {member.initial}
                </div>

                <h3>{member.name}</h3>
                <p>Developer</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
