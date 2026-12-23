import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import "./shared/styles/global.css";
import "./features/feed/feed.css";
import "./features/stories/stories.css";
import "./features/profile/profile.css";
import "./features/chat/chat.css";
import router from "./app/router.jsx";
import { store } from "./app/store.js";
import "./shared/styles/buttons.css";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <RouterProvider router={router} />
  </Provider>,
);
