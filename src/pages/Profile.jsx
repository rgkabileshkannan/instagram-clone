import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { updateusername } from "../features/authslice";

function Profile() {
  const user = useSelector((state) => state.auth.user);

  const [profile, setprofile] = useState(null);
  const [posts, setposts] = useState([]);
  const [edit, setedit] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    axios
      .get(`http://localhost:3001/profiles?username=${user}`)
      .then((data) => {
        setprofile(data.data[0]);
      });

    axios.get(`http://localhost:3001/posts?username=${user}`).then((data) => {
      setposts(data.data);
    });
  }, [user]);

  function handleonchange(e) {
    setprofile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  const handleupdate = async () => {
    try {
      // Update profile collection
      const res = await axios.patch(
        `http://localhost:3001/profiles/${profile.id}`,
        {
          username: profile.username,
          bio: profile.bio,
        },
      );

      // Find old username in user collection
      const userres = await axios.get(
        `http://localhost:3001/user?username=${user}`,
      );

      // Update login username
      if (userres.data.length > 0) {
        await axios.patch(`http://localhost:3001/user/${userres.data[0].id}`, {
          username: profile.username,
        });
      }

      // Update localStorage
      localStorage.setItem("user", profile.username);

      // Update Redux
      dispatch(updateusername(profile.username));

      setprofile(res.data);
      setedit(false);

      console.log("Profile updated successfully");
    } catch (error) {
      console.log("Update error:", error);
    }
  };

  return (
    <div className="posttop m-5">
      {profile ? (
        <div>
          <div className="d-flex align-items-center gap-5">
            <img
              src={profile.profileImage}
              className="profile rounded-circle"
              alt="profile"
            />

            <div className="d-flex gap-4">
              <span>
                <b>{posts.length}</b> posts
              </span>
              <span>
                <b>{profile.followers ?? 0}</b> followers
              </span>
              <span>
                <b>{profile.following ?? 0}</b> following
              </span>

              <i
                className="bi bi-pencil-fill"
                onClick={() => setedit(true)}
                style={{ cursor: "pointer" }}
              >
                edit
              </i>
            </div>
          </div>

          <h5>{profile.username}</h5>
          <p>{profile.bio}</p>

          {edit && (
            <div>
              <input
                type="text"
                value={profile.username}
                name="username"
                className="form-control my-4"
                onChange={handleonchange}
              />

              <input
                type="text"
                value={profile.bio}
                name="bio"
                className="form-control"
                placeholder="Enter your bio"
                onChange={handleonchange}
              />

              <button className="btn btn-primary my-4" onClick={handleupdate}>
                Update
              </button>
            </div>
          )}
        </div>
      ) : (
        <div>loading...</div>
      )}

      <div className="icon-container">
        <i className="bi bi-layout-three-columns"></i>
      </div>

      <hr />

      <div className="propost d-flex">
        {posts.map((post) => (
          <img
            key={post.id}
            src={post.postImage}
            className="img-thumbnail"
            alt="post"
          />
        ))}
      </div>
    </div>
  );
}

export default Profile;
