import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import instagramLogo from "../../../assets/instagram-logo.png";
import instagramWordmark from "../../../assets/Instatextlogo.webp";

function Sidebar({ variant = "home" }) {
  const user = useSelector((state) => state.auth.user);

  return (
    <div className="sidebar-panel">
      <section className="sidebar-brand" aria-label="Instagram">
        <img
          className="sidebar-brand__wordmark"
          src={instagramWordmark}
          alt="Instagram"
        />
        <img
          className="sidebar-brand__icon"
          src={instagramLogo}
          alt=""
          aria-hidden="true"
        />
        {user && <span className="sidebar-brand__user">{user}</span>}
      </section>

      {variant === "admin" ? (
        <nav className="sidebar-nav" aria-label="Admin navigation">
          <a
            href="#manage-users"
            className="sidebar-nav__link"
            aria-label="Manage users"
          >
            <i className="bi bi-people" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Manage Users</span>
          </a>

          <a
            href="#manage-posts"
            className="sidebar-nav__link"
            aria-label="Manage posts"
          >
            <i className="bi bi-grid" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Manage Posts</span>
          </a>
        </nav>
      ) : (
        <nav className="sidebar-nav" aria-label="Main navigation">
          <NavLink
            to="/home"
            end
            className="sidebar-nav__link"
            aria-label="Home"
          >
            <i className="bi bi-house" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Home</span>
          </NavLink>

          <NavLink
            to="/home/chat"
            className="sidebar-nav__link"
            aria-label="Chat"
          >
            <i className="bi bi-chat-dots" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Chat</span>
          </NavLink>

          <NavLink
            to="/home/profile"
            className="sidebar-nav__link"
            aria-label="Profile"
          >
            <i className="bi bi-person" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Profile</span>
          </NavLink>
        </nav>
      )}
    </div>
  );
}

export default Sidebar;
