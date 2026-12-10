import { useState } from "react";
import {
  useAddPostMutation,
  useDeletePostMutation,
} from "../../api/apiSlice.js";
import {
  MAX_MEDIA_SIZE_BYTES,
  MAX_MEDIA_SIZE_MB,
  MAX_VIDEO_DURATION_SECONDS,
} from "../../../shared/config/appConfig.js";

function useProfilePosts(user, profile) {
  const [addPost, setAddPost] = useState(false);
  const [postImage, setPostImage] = useState("");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [addPostRequest] = useAddPostMutation();
  const [deletePostRequest] = useDeletePostMutation();

  function handlePostImage(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > MAX_MEDIA_SIZE_BYTES) {
      alert(`Post media must be ${MAX_MEDIA_SIZE_MB} MB or smaller.`);
      event.target.value = "";
      setPostImage("");
      return;
    }

    if (file.type.startsWith("video/")) {
      const video = document.createElement("video");
      const videoUrl = URL.createObjectURL(file);
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(videoUrl);
        if (video.duration > MAX_VIDEO_DURATION_SECONDS) {
          alert(`Video must be ${MAX_VIDEO_DURATION_SECONDS} seconds or less.`);
          event.target.value = "";
          setPostImage("");
          return;
        }

        const reader = new FileReader();
        reader.onload = () => setPostImage(reader.result);
        reader.readAsDataURL(file);
      };
      video.onerror = () => {
        URL.revokeObjectURL(videoUrl);
        alert("Unable to read video");
        event.target.value = "";
      };
      video.src = videoUrl;
    } else if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setPostImage(reader.result);
      reader.readAsDataURL(file);
    } else {
      alert("Select an image or video");
      event.target.value = "";
    }
  }

  async function addProfilePost() {
    if (!profile) {
      alert("Profile is loading");
      return;
    }
    if (!postImage) {
      alert("Please select an image or video");
      return;
    }

    try {
      await addPostRequest({
        username: user,
        profileImage: profile.profileImage,
        postImage,
        location,
        caption,
        likes: 0,
        likedBy: [],
        comments: 0,
        time: "Just now",
        isLiked: false,
      }).unwrap();
      cancelPost();
      alert("Post added successfully");
    } catch (error) {
      console.error("Unable to add post:", error);
      alert("Unable to add post");
    }
  }

  async function deletePost(id) {
    if (
      !window.confirm("Are you sure you want to delete this post?")
    ) {
      return;
    }

    try {
      await deletePostRequest(id).unwrap();
      alert("Post deleted successfully");
    } catch (error) {
      console.error("Unable to delete post:", error);
      alert("Unable to delete post");
    }
  }

  function cancelPost() {
    setAddPost(false);
    setPostImage("");
    setCaption("");
    setLocation("");
  }

  return {
    addPost,
    setAddPost,
    postImage,
    caption,
    setCaption,
    location,
    setLocation,
    handlePostImage,
    addProfilePost,
    deletePost,
    cancelPost,
  };
}

export default useProfilePosts;
