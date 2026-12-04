import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Stories() {
  const [story, setstory] = useState([]);
  const navigate = useNavigate();
  let tot = story.length;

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
    <div className=" story d-flex  mb-4">
      {story.length > 0 ? (
        story.map((sto) => (
          <div
            key={sto.id}
            className="mx-1"
            onClick={() => {
              navigate(`/story/${sto.id}/${tot}`);
            }}
          >
            <div className="story-img">
              <img
                src={sto.profileImage}
                alt="dp"
                className="storydp  rounded-circle"
              />
            </div>

            <p className="text-truncate" style={{ width: "50px" }}>
              {sto.username}
            </p>
          </div>
        ))
      ) : (
        <p>loading</p>
      )}
    </div>
  );
}

export default Stories;
