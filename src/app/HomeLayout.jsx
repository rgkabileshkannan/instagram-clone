import { Outlet } from "react-router-dom";
import Sidebar from "../shared/components/layout/Sidebar.jsx";
import SuggestionsPanel from "../features/profile/components/SuggestionsPanel.jsx";

function HomeLayout() {
  return (
    <div className="home-layout">
      <aside className="home-layout__sidebar" aria-label="Sidebar">
        <Sidebar />
      </aside>
      <main className="home-layout__content">
        <Outlet />
      </main>
      <aside className="home-layout__suggestions" aria-label="Suggestions">
        <SuggestionsPanel />
      </aside>
    </div>
  );
}

export default HomeLayout;
