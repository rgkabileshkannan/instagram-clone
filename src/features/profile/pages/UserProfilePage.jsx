import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useAddFollowMutation,
  useGetFollowsQuery,
  useGetPostsQuery,
  useGetProfilesQuery,
  useLazyGetFollowsQuery,
  useLazyGetProfilesQuery,
  useUpdateProfileMutation,
} from "../../api/apiSlice.js";
import UserProfileContent from "../components/UserProfileContent.jsx";

function UserProfilePage() {
  const { username } = useParams();
  const currentUser = useSelector((state) => state.auth.user);
  const navigate = useNavigate();
  const profileQuery = useGetProfilesQuery(username, { skip: !username });
  const postsQuery = useGetPostsQuery(username, { skip: !username });
  const followQuery = useGetFollowsQuery(
    { follower: currentUser, following: username },
    { skip: !currentUser || !username },
  );
  const [loadFollows] = useLazyGetFollowsQuery();
  const [loadProfiles] = useLazyGetProfilesQuery();
  const [addFollow, { isLoading: followPending }] = useAddFollowMutation();
  const [updateProfile] = useUpdateProfileMutation();
  const [followErrorState, setFollowErrorState] = useState(null);

  const profile = profileQuery.currentData?.find(
    (item) => item.username === username,
  );
  const posts = postsQuery.currentData ?? [];
  const followRecords = followQuery.currentData ?? [];
  const isFollowing =
    followQuery.isLoading || followQuery.isError
      ? null
      : followRecords.length > 0;

  const followError =
    followErrorState?.username === username &&
    followErrorState?.currentUser === currentUser
      ? followErrorState.message
      : "";

  async function handleFollow() {
    if (!currentUser || !profile || isFollowing || followQuery.isLoading) return;

    setFollowErrorState({ username, currentUser, message: "" });
    try {
      const [existingFollows, profiles] = await Promise.all([
        loadFollows({
          follower: currentUser,
          following: username,
        }).unwrap(),
        loadProfiles().unwrap(),
      ]);

      if (existingFollows.length > 0) return;

      const currentProfile = profiles.find(
        (item) => item.username === currentUser,
      );
      const targetProfile = profiles.find(
        (item) => item.username === username,
      );
      if (!currentProfile || !targetProfile) {
        throw new Error("Profile not found");
      }

      await addFollow({ follower: currentUser, following: username }).unwrap();
      await Promise.all([
        updateProfile({
          id: targetProfile.id,
          followers: (targetProfile.followers ?? 0) + 1,
        }).unwrap(),
        updateProfile({
          id: currentProfile.id,
          following: (currentProfile.following ?? 0) + 1,
        }).unwrap(),
      ]);
    } catch (error) {
      console.error("Unable to follow user:", error);
      setFollowErrorState({
        username,
        currentUser,
        message: "Unable to follow this user. Please try again.",
      });
    }
  }

  if (profileQuery.isLoading || postsQuery.isLoading) {
    return (
      <div className="profile-page">
        <p>Loading profile...</p>
      </div>
    );
  }

  if (profileQuery.isError || postsQuery.isError || !profile) {
    return (
      <div className="profile-page">
        <p role="alert">
          {profileQuery.isError || postsQuery.isError
            ? "Unable to load this profile."
            : "This profile could not be found."}
        </p>
      </div>
    );
  }

  return (
    <UserProfileContent
      profile={profile}
      posts={posts}
      currentUser={currentUser}
      isFollowing={isFollowing}
      followPending={followPending}
      followError={
        followError ||
        (followQuery.isError ? "Unable to check follow status." : "")
      }
      onFollow={handleFollow}
      onMessage={() =>
        navigate(`/home/chat?with=${encodeURIComponent(profile.username)}`)
      }
    />
  );
}

export default UserProfilePage;
