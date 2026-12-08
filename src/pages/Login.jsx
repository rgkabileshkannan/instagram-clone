import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import { Link } from "react-router-dom";
import { login, logout } from "../features/authslice";

function Login() {
  const [username, setusername] = useState("");
  const [password, setpassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    localStorage.removeItem("user");
    localStorage.removeItem("role");

    dispatch(logout());
  }, [dispatch]);

  function handlelogin(e) {
    e.preventDefault();

    console.log("Login button clicked");

    fetch("http://localhost:3001/user")
      .then((res) => {
        console.log("API response:", res.status);
        return res.json();
      })
      .then((data) => {
        console.log("User data:", data);

        const check = data.find(
          (u) => u.username === username && u.password === password,
        );

        console.log("Matched user:", check);

        if (check) {
          localStorage.setItem("user", check.username);
          localStorage.setItem("role", check.role);

          dispatch(
            login({
              username: check.username,
              role: check.role,
            }),
          );

          if (check.role === "admin") {
            navigate("/admin/dashboard");
          } else {
            navigate("/home");
          }
        } else {
          alert("Wrong username or password");
        }
      })
      .catch((err) => {
        console.log("Login error:", err);
        alert("Unable to connect to server");
      });
  }
  return (
    <div className="logincontainer">
      <form className="loginbox" onSubmit={handlelogin}>
        <img src="src\assets\Instatextlogo.webp" alt="" />

        <input
          type="text"
          placeholder="Phone number,username or email"
          value={username}
          onChange={(e) => setusername(e.target.value)}
        />
        <div className="password-container ">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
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

        <button className="btn btn-primary" type="submit">
          Log in
        </button>

        <p>Forget password ?</p>

        <hr />

        <p>
          Create new account - <Link to="/signup">Sign up</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
