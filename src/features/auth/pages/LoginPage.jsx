import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { login, logout } from "../authSlice.js";
import { useLoginMutation } from "../../api/apiSlice.js";
import instagramWordmark from "../../../assets/Instatextlogo.webp";

function LoginPage() {
  const [username, setusername] = useState("");
  const [password, setpassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loginRequest, { isLoading }] = useLoginMutation();

  useEffect(() => {
    localStorage.removeItem("user");
    localStorage.removeItem("role");

    dispatch(logout());
  }, [dispatch]);

  async function handleLogin(event) {
    event.preventDefault();
    setFormError("");

    try {
      const account = await loginRequest({ username, password }).unwrap();
      localStorage.setItem("user", account.username);
      localStorage.setItem("role", account.role);
      dispatch(login({ username: account.username, role: account.role }));
      navigate(account.role === "admin" ? "/admin/dashboard" : "/home");
    } catch (error) {
      setFormError(error?.data?.error || "Unable to sign in. Please try again.");
    }
  }

  return (
    <div className="logincontainer">
      <form className="loginbox" onSubmit={handleLogin}>
        <img src={instagramWordmark} alt="Instagram" />

        <input
          type="text"
          placeholder="Phone number,username or email"
          aria-label="Username"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setusername(e.target.value)}
        />
        <div className="password-container ">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            aria-label="Password"
            autoComplete="current-password"
            maxLength={256}
            required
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

        {formError && <p role="alert">{formError}</p>}

        <button className="btn btn-primary" type="submit" disabled={isLoading}>
          {isLoading ? "Logging in..." : "Log in"}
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

export default LoginPage;
