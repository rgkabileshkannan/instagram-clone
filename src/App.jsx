import Sidebar from "./components/Sidebar";
import { Outlet } from "react-router-dom";
import Suggestion from "./components/Suggestion";

function App() {
  return (
    <div className="home-layout">
      <aside className="home-layout__sidebar" aria-label="Sidebar">
        <Sidebar />
      </aside>
      <main className="home-layout__content">
        <Outlet />
      </main>
      <aside className="home-layout__suggestions" aria-label="Suggestions">
        <Suggestion />
      </aside>
    </div>
  );
}

export default App;
