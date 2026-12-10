import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSignupMutation } from "../../api/apiSlice.js";
import defaultImage from "../../../assets/defaultimg.webp";

function SignupPage() {
  const navigate = useNavigate();
  const [fullname, setfullname] = useState("");
  const [email, setemail] = useState("");
  const [username, setusername] = useState("");
  const [password, setpassword] = useState("");
  const [confirmpassword, setconfirmpassword] = useState("");
  const [profileImage, setprofileImage] = useState(defaultImage);
  const [formError, setFormError] = useState("");
  const [signupRequest, { isLoading }] = useSignupMutation();

  // --------------- Profile image upload
  function handleimagechange(e) {
    const file = e.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onload = () => {
        setprofileImage(reader.result);
      };

      reader.readAsDataURL(file);
    }
  }

  async function handlesignup(e) {
    e.preventDefault();
    setFormError("");

    // Check password
    if (password !== confirmpassword) {
      setFormError("Password does not match.");
      return;
    }

    try {
      await signupRequest({
        fullname,
        email,
        username,
        password,
        profileImage,
      }).unwrap();
      alert("Signup successful");
      navigate("/");
    } catch (error) {
      setFormError(error?.data?.error || "Signup failed. Please try again.");
    }
  }

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card p-4">
            <h2 className="text-center mb-4">Sign Up</h2>

            <form onSubmit={handlesignup}>
              {/* Profile picture */}
              <div className="text-center mb-3">
                <img
                  src={profileImage}
                  alt="profile"
                  className="rounded-circle"
                  style={{
                    width: "100px",
                    height: "100px",
                    objectFit: "cover",
                  }}
                />

                <input
                  type="file"
                  accept="image/*"
                  className="form-control mt-3"
                  onChange={handleimagechange}
                />
              </div>

              <input
                type="text"
                className="form-control my-3"
                placeholder="Full name"
                value={fullname}
                onChange={(e) => setfullname(e.target.value)}
                required
              />

              <input
                type="text"
                className="form-control my-3"
                placeholder="Mobile number or email"
                value={email}
                onChange={(e) => setemail(e.target.value)}
                required
              />

              <input
                type="text"
                className="form-control my-3"
                placeholder="Username"
                autoComplete="username"
                value={username}
                onChange={(e) => setusername(e.target.value)}
                required
              />

              <input
                type="password"
                className="form-control my-3"
                placeholder="Password"
                autoComplete="new-password"
                maxLength={256}
                value={password}
                onChange={(e) => setpassword(e.target.value)}
                required
              />

              <input
                type="password"
                className="form-control my-3"
                placeholder="Confirm Password"
                autoComplete="new-password"
                maxLength={256}
                value={confirmpassword}
                onChange={(e) => setconfirmpassword(e.target.value)}
                required
              />

              {formError && <p role="alert">{formError}</p>}

              <button
                type="submit"
                className="btn btn-primary w-100 my-3"
                disabled={isLoading}
              >
                {isLoading ? "Signing up..." : "Sign Up"}
              </button>
            </form>

            <p className="text-center">
              Already have an account?{" "}
              <span
                onClick={() => navigate("/")}
                style={{ cursor: "pointer", color: "blue" }}
              >
                Login
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
