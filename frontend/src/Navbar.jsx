import "./Navbar.css";
import invertlogo from "./assets/trackers_inverted_logo.png";

const Navbar = () => {
  
  return (
<nav className="navbar">
  <div className="navbar-brand">
    <img src={invertlogo} alt="Tracker logo" />
  </div>
  <ul className="nav-links">
    <li><a href="/">Home</a></li>
    <li><a href="/internships">Internships</a></li>
    <li><a href="/about">About</a></li>
    <li><a href="/contact">Contact</a></li>
  </ul>
</nav>
  );
};

export default Navbar;