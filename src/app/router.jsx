import { createBrowserRouter } from "react-router-dom";
import HomeLayout from "./HomeLayout.jsx";
import AdminDashboardPage from "../features/admin/pages/AdminDashboardPage.jsx";
import AdminManagePostsPage from "../features/admin/pages/AdminManagePostsPage.jsx";
import ChatPage from "../features/chat/pages/ChatPage.jsx";
import FeedPage from "../features/feed/pages/FeedPage.jsx";
import LoginPage from "../features/auth/pages/LoginPage.jsx";
import SignupPage from "../features/auth/pages/SignupPage.jsx";
import MyProfilePage from "../features/profile/pages/MyProfilePage.jsx";
import UserProfilePage from "../features/profile/pages/UserProfilePage.jsx";
import StoryViewerPage from "../features/stories/pages/StoryViewerPage.jsx";
import ProtectedRoute from "../shared/components/routing/ProtectedRoute.jsx";

const router = createBrowserRouter([
  { path: "/", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <ProtectedRoute role="user" />,
    children: [
      {
        path: "/home",
        element: <HomeLayout />,
        children: [
          { index: true, element: <FeedPage /> },
          { path: "profile", element: <MyProfilePage /> },
          { path: "users/:username", element: <UserProfilePage /> },
          { path: "chat", element: <ChatPage /> },
        ],
      },
      {
        path: "/story/:id/:tot",
        element: <HomeLayout />,
        children: [{ index: true, element: <StoryViewerPage /> }],
      },
    ],
  },
  {
    element: <ProtectedRoute role="admin" />,
    children: [
      { path: "/admin/dashboard", element: <AdminDashboardPage /> },
      { path: "/admin/posts", element: <AdminManagePostsPage /> },
    ],
  },
]);

export default router;
