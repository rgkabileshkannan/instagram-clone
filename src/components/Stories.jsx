import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Stories() {
  const [story, setstory] = useState([]);
  const navigate = useNavigate();
  const tot = story.length;

  function fetchstory() {
    fetch("http://localhost:3001/story")
      .then((data) => data.json())
      .then((data) => setstory(data))
      .catch((err) => console.log(err));
  }

  useEffect(() => {
    fetchstory();
  }, []);

  return (
    <div className="story-list" aria-label="Stories">
      {story.length > 0 ? (
        story.map((sto) => (
          <button
            key={sto.id}
            type="button"
            className="story-item"
            aria-label={`View ${sto.username}'s story`}
            onClick={() => {
              navigate(`/story/${sto.id}/${tot}`);
            }}
          >
            <span className="story-item__ring">
              <img
                src={sto.profileImage}
                alt=""
                className="story-item__avatar"
              />
            </span>

            <span className="story-item__name">
              {sto.username}
            </span>
          </button>
        ))
      ) : (
        <p className="stories-loading">Loading stories...</p>
      )}
    </div>
  );
}

export default Stories;
