import Sidebar from "./components/Sidebar";
import { Outlet } from "react-router-dom";
import Suggestion from "./components/Suggestion";

function App() {
  return (
    <>
      <div className=" full d-flex vh-100">
        <div className="w-20">
          <Sidebar />
        </div>
        <div className="w-50">
          <Outlet />
        </div>
        <div className="w-30">
          <Suggestion />
        </div>
      </div>
    </>
  );
}

export default App;
