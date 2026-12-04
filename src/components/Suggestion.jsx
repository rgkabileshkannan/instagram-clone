import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../features/authslice";
import { useSelector } from "react-redux";

function Suggestion() {
  const navigate = useNavigate();

  const [profile, setprofile] = useState(null);
  const [suggestion, setsuggestion] = useState([]);
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    fetch(`http://localhost:3001/profiles?username=${user}`)
      .then((data) => data.json())
      .then((data) => setprofile(data[0]))
      .catch((err) => console.log(err));

    fetch("http://localhost:3001/suggestion")
      .then((data) => data.json())
      .then((data) => setsuggestion(data))
      .catch((err) => console.log(err));
  }, [user]);

  return (
    <div className="suggestion   m-4">
      <div>
        <div className="d-flex align-items-center">
          {profile ? (
            <>
              <img
                className="dp rounded-circle"
                src={profile.profileImage}
                alt=""
              />
              <h5>{profile.username}</h5>
              <p className="swt ms-auto text-primary">Switch</p>
            </>
          ) : (
            <p>loading profile...</p>
          )}

          <button
            className="logo w-30 ms-auto"
            onClick={() => {
              localStorage.removeItem("user");
              localStorage.removeItem("role");

              dispatch(logout());

              navigate("/", { replace: true });
            }}
          >
            logout
          </button>
        </div>
        <div className="d-flex">
          <h6>suggested for you</h6>
          <b className="ms-auto w-25">see All</b>
        </div>
      </div>
      <div>
        {suggestion.map((sugg) => (
          <div className="" key={sugg.id}>
            <div className="d-flex">
              <img
                className=" dp rounded-circle"
                src={sugg.profileImage}
                alt=""
              />
              <h5>{sugg.username}</h5>

              <FollowButton />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FollowButton() {
  const [Following, setFollowing] = useState(false);

  return (
    <button
      className=" follow w-30 ms-auto   "
      onClick={() => setFollowing(!Following)}
    >
      {Following ? "Following" : "Follow"}
    </button>
  );
}

export default Suggestion;
