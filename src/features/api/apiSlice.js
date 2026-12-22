import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import {
  createItem,
  createPost,
  deleteItem,
  getCollection,
  login,
  renameUserAndPosts,
  signup,
  updateItem,
} from "../../shared/services/localDataStore.js";

function listTags(type, items = [], getId = (item) => item.id) {
  return [
    { type, id: "LIST" },
    ...items.map((item) => ({ type, id: getId(item) })),
  ];
}

function localResult(operation) {
  try {
    return { data: operation() };
  } catch (error) {
    return {
      error: {
        status: "CUSTOM_ERROR",
        error: error.message || "Unable to access browser storage.",
        data: { error: error.message || "Unable to access browser storage." },
      },
    };
  }
}

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fakeBaseQuery(),
  tagTypes: ["Profile", "Post", "Follow", "Story"],
  endpoints: (builder) => ({
    login: builder.mutation({
      queryFn: (credentials) => localResult(() => login(credentials)),
    }),
    signup: builder.mutation({
      queryFn: (account) => localResult(() => signup(account)),
    }),
    getProfiles: builder.query({
      queryFn: (username) =>
        localResult(() => getCollection("profiles", username ? { username } : {})),
      providesTags: (profiles) => listTags("Profile", profiles),
    }),
    getPosts: builder.query({
      queryFn: (username) =>
        localResult(() => getCollection("posts", username ? { username } : {})),
      providesTags: (posts) =>
        listTags("Post", posts, (post) => post.recordId ?? post.id),
    }),
    getFollows: builder.query({
      queryFn: (filters) => localResult(() => getCollection("follows", filters)),
      providesTags: (follows) => listTags("Follow", follows),
    }),
    getStories: builder.query({
      queryFn: () => localResult(() => getCollection("story")),
      providesTags: (stories) => listTags("Story", stories),
    }),
    updateProfile: builder.mutation({
      queryFn: ({ id, ...updates }) =>
        localResult(() => updateItem("profiles", id, updates)),
      invalidatesTags: ["Profile"],
    }),
    addFollow: builder.mutation({
      queryFn: (body) => localResult(() => createItem("follows", body)),
      invalidatesTags: ["Follow", "Profile"],
    }),
    deleteFollow: builder.mutation({
      queryFn: (id) => localResult(() => deleteItem("follows", id)),
      invalidatesTags: ["Follow", "Profile"],
    }),
    addPost: builder.mutation({
      queryFn: (body) => localResult(() => createPost(body)),
      invalidatesTags: ["Post"],
    }),
    updatePost: builder.mutation({
      queryFn: ({ id, ...updates }) =>
        localResult(() => updateItem("posts", id, updates)),
      invalidatesTags: ["Post"],
    }),
    deletePost: builder.mutation({
      queryFn: (id) => localResult(() => deleteItem("posts", id)),
      invalidatesTags: ["Post"],
    }),
    renameUserAndPosts: builder.mutation({
      queryFn: (changes) => localResult(() => renameUserAndPosts(changes)),
      invalidatesTags: ["Profile", "Post"],
    }),
    addStory: builder.mutation({
      queryFn: (body) => localResult(() => createItem("story", body)),
      invalidatesTags: ["Story"],
    }),
    updateStory: builder.mutation({
      queryFn: ({ id, ...updates }) =>
        localResult(() => updateItem("story", id, updates)),
      invalidatesTags: ["Story"],
    }),
    deleteStory: builder.mutation({
      queryFn: (id) => localResult(() => deleteItem("story", id)),
      invalidatesTags: ["Story"],
    }),
  }),
});

export const {
  useLoginMutation,
  useSignupMutation,
  useGetProfilesQuery,
  useGetPostsQuery,
  useGetFollowsQuery,
  useGetStoriesQuery,
  useLazyGetFollowsQuery,
  useLazyGetProfilesQuery,
  useUpdateProfileMutation,
  useAddFollowMutation,
  useDeleteFollowMutation,
  useAddPostMutation,
  useUpdatePostMutation,
  useDeletePostMutation,
  useRenameUserAndPostsMutation,
  useAddStoryMutation,
  useUpdateStoryMutation,
  useDeleteStoryMutation,
} = apiSlice;
