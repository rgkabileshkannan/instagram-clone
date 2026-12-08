import { createRoot } from "react-dom/client";

import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./features/store.js";
import Login from "./pages/Login.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import App from "./App.jsx";
import Feed from "./pages/Feed.jsx";
import Viewstory from "./pages/Viewstory.jsx";
import Profile from "./pages/Profile.jsx";
import AdminDashboard from "./admin/Admindashboard.jsx";
import Signup from "./pages/Signup.jsx";
import "./index.css";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  {
    element: <ProtectedRoute role="user" />,
    children: [
      {
        path: "/home",
        element: <App />,
        children: [
          { index: true, element: <Feed /> },
          { path: "profile", element: <Profile /> },
        ],
      },
      {
        path: "/story/:id/:tot",
        element: <App />,
        children: [{ index: true, element: <Viewstory /> }],
      },
    ],
  },
  {
    element: <ProtectedRoute role="admin" />,
    children: [
      {
        path: "/admin/dashboard",
        element: <AdminDashboard />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <RouterProvider router={router} />
  </Provider>,
);
