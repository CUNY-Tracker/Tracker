
import { NavLink } from "react-router-dom";
import { useAuth } from "react-oidc-context";
import "./Navbar.css";
import invertlogo from "./assets/trackers_inverted_logo.png";

const Navbar = () => {
  const auth = useAuth();

  // Read Cognito groups from the access token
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

  // Log out of Trackers and Cognito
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
        "http://localhost:5173/"
      );

      window.location.assign(logoutUrl.toString());
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <img src={invertlogo} alt="Tracker logo" />
      </div>

      <ul className="nav-links">
        <li>
          <NavLink to="/home">Home</NavLink>
        </li>

        <li>
          <NavLink to="/explore">Explore</NavLink>
        </li>

        {/* Only Posters can see Post */}
        {isPoster && (
          <li>
            <NavLink to="/post">Post</NavLink>
          </li>
        )}

        <li>
          <NavLink to="/about">About</NavLink>
        </li>

        {/* Only Admins can see the Admin Dashboard */}
        {isAdmin && (
          <li>
            <NavLink to="/admin">Admin</NavLink>
          </li>
        )}

        <li>
          <button type="button" onClick={handleLogout}>
            Log Out
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
