import { useRef, useState } from "react";
import { useAddStoryMutation } from "../../api/apiSlice.js";
import {
  MAX_MEDIA_SIZE_BYTES,
  MAX_MEDIA_SIZE_MB,
  MAX_REQUEST_SIZE_BYTES,
  MAX_STORY_CAPTION_LENGTH,
  MAX_VIDEO_DURATION_SECONDS,
  STORY_DURATION_MS,
} from "../../../shared/config/appConfig.js";

function StoryComposer({ user, profileImage, onClose }) {
  const [mediaData, setMediaData] = useState("");
  const [mediaType, setMediaType] = useState("");
  const [caption, setCaption] = useState("");
  const [mediaError, setMediaError] = useState("");
  const [postError, setPostError] = useState("");
  const [addStory, { isLoading: posting }] = useAddStoryMutation();
  const fileInput = useRef(null);

  function reset() {
    setMediaData("");
    setMediaType("");
    setCaption("");
    setMediaError("");
    setPostError("");
    fileInput.current.value = "";
  }

  function close() {
    if (posting) return;
    reset();
    onClose();
  }

  function handleMediaChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setMediaData("");
    setMediaError("");
    const type = file.type.startsWith("video/")
      ? "video"
      : file.type.startsWith("image/")
        ? "image"
        : "";

    if (!type || file.size > MAX_MEDIA_SIZE_BYTES) {
      setMediaError(
        !type
          ? "Choose an image or video file."
          : `Story media must be ${MAX_MEDIA_SIZE_MB} MB or smaller.`,
      );
      event.target.value = "";
      return;
    }

    setMediaType(type);
    const readFile = () => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setMediaData(reader.result);
        } else {
          setMediaError("Unable to read the selected file.");
        }
      };
      reader.onerror = () => setMediaError("Unable to read the selected file.");
      reader.readAsDataURL(file);
    };

    if (type === "image") {
      readFile();
      return;
    }

    const videoUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(videoUrl);
      if (duration > MAX_VIDEO_DURATION_SECONDS) {
        setMediaError(
          `Story videos must be ${MAX_VIDEO_DURATION_SECONDS} seconds or shorter.`,
        );
        event.target.value = "";
      } else {
        readFile();
      }
    };
    video.onerror = () => {
      URL.revokeObjectURL(videoUrl);
      setMediaError("Unable to read the selected video.");
      event.target.value = "";
    };
    video.src = videoUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user || !mediaData || posting) return;

    setPostError("");
    const createdAt = new Date();
    const story = {
      username: user,
      profileImage,
      postImage: mediaData,
      mediaType,
      caption: caption.trim(),
      createdAt: createdAt.toISOString(),
      expiresAt: new Date(createdAt.getTime() + STORY_DURATION_MS).toISOString(),
      viewers: [],
    };

    try {
      if (new Blob([JSON.stringify(story)]).size > MAX_REQUEST_SIZE_BYTES) {
        setPostError("This story is too large to upload. Choose a smaller media file.");
        return;
      }

      await addStory(story).unwrap();
      reset();
      onClose();
    } catch (error) {
      console.error("Story upload error:", error);
      setPostError("Unable to post your story. Please try again.");
    }
  }

  return (
    <div
      className="story-composer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className="story-composer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-composer-title"
      >
        <header className="story-composer__header">
          <h2 id="story-composer-title">Add to your story</h2>
          <button
            type="button"
            className="story-composer__close button-icon"
            aria-label="Close story creator"
            onClick={close}
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <input
            ref={fileInput}
            type="file"
            accept="image/*,video/*"
            className="form-control mb-3"
            onChange={handleMediaChange}
          />
          {mediaData &&
            (mediaType === "video" ? (
              <video
                className="story-composer__preview"
                src={mediaData}
                controls
                playsInline
              />
            ) : (
              <img
                className="story-composer__preview"
                src={mediaData}
                alt="Story preview"
              />
            ))}
          {mediaError && <p className="story-form-error" role="alert">{mediaError}</p>}
          <textarea
            className="form-control my-3"
            value={caption}
            maxLength={MAX_STORY_CAPTION_LENGTH}
            placeholder="Add a caption"
            aria-label="Story caption"
            onChange={(event) => setCaption(event.target.value)}
          />
          {postError && <p className="story-form-error" role="alert">{postError}</p>}
          <div className="story-composer__actions">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={close}
              disabled={posting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!mediaData || posting}
            >
              {posting ? "Posting..." : "Post story"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default StoryComposer;
