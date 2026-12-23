import { useState } from "react";
import { updateusername } from "../../auth/authSlice.js";
import {
  useRenameUserAndPostsMutation,
  useUpdateProfileMutation,
} from "../../api/apiSlice.js";

function useProfileEditor(user, profile, dispatch) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(null);
  const [updateProfileRequest] = useUpdateProfileMutation();
  const [renameUserAndPosts] = useRenameUserAndPostsMutation();

  function handleChange(event) {
    setDraft((currentProfile) => ({
      ...currentProfile,
      [event.target.name]: event.target.value,
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () =>
      setDraft((currentProfile) => ({
        ...currentProfile,
        profileImage: reader.result,
      }));
    reader.readAsDataURL(file);
  }

  async function updateProfile() {
    if (!draft || !profile) return;

    try {
      await updateProfileRequest({
        id: draft.id,
        username: draft.username,
        bio: draft.bio,
        profileImage: draft.profileImage,
      }).unwrap();
      await renameUserAndPosts({
        currentUsername: user,
        newUsername: draft.username,
        profileImage: draft.profileImage,
      }).unwrap();

      localStorage.setItem("user", draft.username);
      dispatch(updateusername(draft.username));
      cancelEdit();
    } catch (error) {
      console.error("Unable to update profile:", error);
      alert("Unable to update profile");
    }
  }

  function cancelEdit() {
    setEdit(false);
    setDraft(null);
  }

  return {
    edit,
    startEdit: () => {
      setDraft(profile);
      setEdit(true);
    },
    cancelEdit,
    draft,
    handleChange,
    handleImageChange,
    updateProfile,
  };
}

export default useProfileEditor;
