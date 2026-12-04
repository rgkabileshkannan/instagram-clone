import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

function Sidebar() {
  const user = useSelector((state) => state.auth.user);

  return (
    <div className="m-3 position-fixed">
      <div className="d-flex flex-column gap-3">
        <img className="logotext" src="src\assets\Instatextlogo.webp" alt="" />
        <h5>{user}</h5>

        <div className="hoveritem">
          <NavLink to="/home" end className="sidebar-item">
            <i className="bi bi-house"></i> Home
          </NavLink>

          <NavLink to="/home/profile" className="sidebar-item">
            <i className="bi bi-person"></i> Profile
          </NavLink>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
