
import { NavLink } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import "./Navbar.css";

const Navbar = () => {
  const auth = useAuth();

  const getUserGroups = () => {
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

  const groups = getUserGroups();
  const isPoster = groups.includes("Poster");
  const isAdmin = groups.includes("Admin");

  const handleLogout = async () => {
    try {
      await auth.removeUser();

      const logoutUrl = new URL(
        "https://us-east-20prcspatd.auth.us-east-2.amazoncognito.com/logout"
      );

      logoutUrl.searchParams.set(
        "client_id",
        "1oebpjnmm9vbk0ieni45fk11fu"
      );

      logoutUrl.searchParams.set(
        "logout_uri",
        window.location.origin + "/"
      );

      window.location.assign(logoutUrl.toString());
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <nav className="navbar" aria-label="Main navigation">
      <NavLink to="/home" className="navbar-brand">
        Trackers<span className="navbar-brand-dot">.</span>
      </NavLink>

      <ul className="nav-links">
        <li>
          <NavLink
            to="/home"
            className={({ isActive }) =>
              `nav-link${isActive ? " active" : ""}`
            }
          >
            Home
          </NavLink>
        </li>

        <li>
          <NavLink
            to="/explore"
            className={({ isActive }) =>
              `nav-link${isActive ? " active" : ""}`
            }
          >
            Explore
          </NavLink>
        </li>

        {isPoster && (
          <li>
            <NavLink
              to="/post"
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              Post
            </NavLink>
          </li>
        )}

        <li>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `nav-link${isActive ? " active" : ""}`
            }
          >
            About
          </NavLink>
        </li>

        {isAdmin && (
          <li>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              Admin
            </NavLink>
          </li>
        )}

        <li className="nav-logout-item">
          <button
            type="button"
            className="nav-logout"
            onClick={handleLogout}
          >
            Log Out
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
