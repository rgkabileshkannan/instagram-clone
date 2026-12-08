import { createSlice } from "@reduxjs/toolkit";

const savedUser = localStorage.getItem("user");
const savedRole = localStorage.getItem("role");

const authslice = createSlice({
  name: "auth",

  initialState: {
    user: savedUser,
    role: savedRole,
    loggedIn: Boolean(savedUser),
    profileRefresh: false,
  },

  reducers: {
    login: (state, action) => {
      state.user = action.payload.username;
      state.role = action.payload.role;
      state.loggedIn = true;
    },

    logout: (state) => {
      state.user = null;
      state.role = null;
      state.loggedIn = false;
    },

    updateusername: (state, action) => {
      state.user = action.payload;
    },

    profileUpdated: (state) => {
      state.profileRefresh = !state.profileRefresh;
    },
  },
});

export const { login, logout, updateusername, profileUpdated } =
  authslice.actions;

export default authslice.reducer;
