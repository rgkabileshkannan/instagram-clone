import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "../../shared/config/appConfig.js";

function listTags(type, items = []) {
  return [
    { type, id: "LIST" },
    ...items.map((item) => ({ type, id: item.id })),
  ];
}

function buildFilterUrl(resource, filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return query ? `${resource}?${query}` : resource;
}

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  tagTypes: ["Profile", "Post", "Follow", "Story"],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: "auth/login",
        method: "POST",
        body: credentials,
      }),
    }),
    signup: builder.mutation({
      query: (account) => ({
        url: "auth/signup",
        method: "POST",
        body: account,
      }),
    }),
    getProfiles: builder.query({
      query: (username) =>
        buildFilterUrl("profiles", username ? { username } : {}),
      providesTags: (profiles) => listTags("Profile", profiles),
    }),
    getPosts: builder.query({
      query: (username) => buildFilterUrl("posts", username ? { username } : {}),
      providesTags: (posts) => listTags("Post", posts),
    }),
    getFollows: builder.query({
      query: (filters) => buildFilterUrl("follows", filters),
      providesTags: (follows) => listTags("Follow", follows),
    }),
    getStories: builder.query({
      query: () => "story",
      providesTags: (stories) => listTags("Story", stories),
    }),
    updateProfile: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `profiles/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Profile"],
    }),
    addFollow: builder.mutation({
      query: (body) => ({ url: "follows", method: "POST", body }),
      invalidatesTags: ["Follow", "Profile"],
    }),
    deleteFollow: builder.mutation({
      query: (id) => ({
        url: `follows/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Follow", "Profile"],
    }),
    addPost: builder.mutation({
      query: (body) => ({ url: "posts", method: "POST", body }),
      invalidatesTags: ["Post"],
    }),
    updatePost: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `posts/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Post"],
    }),
    deletePost: builder.mutation({
      query: (id) => ({
        url: `posts/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Post"],
    }),
    renameUserAndPosts: builder.mutation({
      async queryFn(
        { currentUsername, newUsername, profileImage },
        _api,
        _extraOptions,
        baseQuery,
      ) {
        const usersResult = await baseQuery(
          `user?username=${encodeURIComponent(currentUsername)}`,
        );
        if (usersResult.error) return { error: usersResult.error };

        const account = usersResult.data[0];
        if (account) {
          const accountResult = await baseQuery({
            url: `user/${encodeURIComponent(account.id)}`,
            method: "PATCH",
            body: { username: newUsername },
          });
          if (accountResult.error) return { error: accountResult.error };
        }

        const postsResult = await baseQuery(
          `posts?username=${encodeURIComponent(currentUsername)}`,
        );
        if (postsResult.error) return { error: postsResult.error };

        const updates = await Promise.all(
          postsResult.data.map((post) =>
            baseQuery({
              url: `posts/${encodeURIComponent(post.id)}`,
              method: "PATCH",
              body: { username: newUsername, profileImage },
            }),
          ),
        );
        const failedUpdate = updates.find((result) => result.error);
        if (failedUpdate) return { error: failedUpdate.error };

        return { data: { username: newUsername } };
      },
      invalidatesTags: ["Post"],
    }),
    addStory: builder.mutation({
      query: (body) => ({ url: "story", method: "POST", body }),
      invalidatesTags: ["Story"],
    }),
    updateStory: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `story/${encodeURIComponent(id)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Story"],
    }),
    deleteStory: builder.mutation({
      query: (id) => ({
        url: `story/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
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
