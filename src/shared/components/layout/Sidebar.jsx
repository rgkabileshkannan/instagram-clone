import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../../features/auth/authSlice.js";
import instagramLogo from "../../../assets/instagram-logo.png";
import instagramWordmark from "../../../assets/Instatextlogo.webp";

function Sidebar({ variant = "home" }) {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    dispatch(logout());
    navigate("/", { replace: true });
  }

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
          <NavLink
            to="/admin/dashboard"
            end
            className="sidebar-nav__link"
            aria-label="Manage users"
          >
            <i className="bi bi-people" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Manage Users</span>
          </NavLink>

          <NavLink
            to="/admin/posts"
            className="sidebar-nav__link"
            aria-label="Manage posts"
          >
            <i className="bi bi-grid" aria-hidden="true"></i>
            <span className="sidebar-nav__label">Manage Posts</span>
          </NavLink>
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

      <button
        type="button"
        className="sidebar-logout"
        onClick={handleLogout}
        aria-label="Log out"
      >
        <i className="bi bi-box-arrow-right" aria-hidden="true"></i>
        <span className="sidebar-nav__label">Log out</span>
      </button>
    </div>
  );
}

export default Sidebar;
