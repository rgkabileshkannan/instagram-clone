import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Signup() {
  const navigate = useNavigate();

  const defaultImage = "/src/assets/defaultimg.webp";

  const [fullname, setfullname] = useState("");
  const [email, setemail] = useState("");
  const [username, setusername] = useState("");
  const [password, setpassword] = useState("");
  const [confirmpassword, setconfirmpassword] = useState("");
  const [profileImage, setprofileImage] = useState(defaultImage);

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

    // Check password
    if (password !== confirmpassword) {
      alert("Password does not match");
      return;
    }

    let newUser = null;

    try {
      // --------------- Get existing users
      const userres = await axios.get("http://localhost:3001/user");

      // --------------- Check duplicate username and email
      const existingUser = userres.data.find(
        (u) => u.username === username || u.email === email,
      );

      if (existingUser) {
        alert("Username or email already exists");
        return;
      }

      // --------------- Save user in db.json
      const res = await axios.post("http://localhost:3001/user", {
        fullname: fullname,
        email: email,
        username: username,
        password: password,
        role: "user",
      });

      newUser = res.data;

      // --------------- Create matching profile
      await axios.post("http://localhost:3001/profiles", {
        fullname: fullname,
        username: username,
        profileImage: profileImage,
        bio: "",
        followers: 0,
        following: 0,
      });

      alert("Signup successful");

      navigate("/");
    } catch (error) {
      console.log("Signup error:", error);

      // --------------- Delete user if profile creation fails
      if (newUser) {
        try {
          await axios.delete(`http://localhost:3001/user/${newUser.id}`);
        } catch (deleteError) {
          console.log("Unable to rollback user:", deleteError);
        }
      }

      alert("Signup failed. Please try again.");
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
                value={username}
                onChange={(e) => setusername(e.target.value)}
                required
              />

              <input
                type="password"
                className="form-control my-3"
                placeholder="Password"
                value={password}
                onChange={(e) => setpassword(e.target.value)}
                required
              />

              <input
                type="password"
                className="form-control my-3"
                placeholder="Confirm Password"
                value={confirmpassword}
                onChange={(e) => setconfirmpassword(e.target.value)}
                required
              />

              <button type="submit" className="btn btn-primary w-100 my-3">
                Sign Up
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

export default Signup;
