import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { login } from "../features/authslice";
import "./admin.css";

function AdminLogin() {
  const [username, setusername] = useState("");
  const [password, setpassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handlelogin(e) {
    e.preventDefault();

    fetch("http://localhost:3001/user")
      .then((data) => data.json())
      .then((data) => {
        const check = data.find(
          (u) =>
            u.username === username &&
            u.password === password &&
            u.role === "admin",
        );

        if (check) {
          localStorage.setItem("user", check.username);
          localStorage.setItem("role", check.role);

          dispatch(
            login({
              username: check.username,
              role: check.role,
            }),
          );

          navigate("/admin/dashboard");
        } else {
          alert("Invalid admin credentials");
        }
      })
      .catch((err) => console.log(err));
  }

  return (
    <div className="logincontainer">
      <form className="loginbox" onSubmit={handlelogin}>
        <h2>Admin Login</h2>

        <input
          type="text"
          placeholder="Admin username"
          value={username}
          onChange={(e) => setusername(e.target.value)}
        />

        <div className="password-container">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Admin password"
            value={password}
            onChange={(e) => setpassword(e.target.value)}
          />
          <span
            style={{
              position: "absolute",
              right: "10px",
              top: "50%",
              transform: "translateY(-50%)",
            }}
          >
            <i
              className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
              onClick={() => setShowPassword(!showPassword)}
            ></i>
          </span>
        </div>

        <button type="submit">Login as Admin</button>
      </form>
    </div>
  );
}

export default AdminLogin;
