import { useState } from "react";
import Login from "./components/Login.jsx";
import Signup from "./components/Signup.jsx";
import ProjectDashboard from "./components/ProjectDashboard.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState("login"); // "login" | "signup"

  if (user) {
    return <ProjectDashboard user={user} onLogout={() => setUser(null)} />;
  }

  return (
    <div className="auth-wrapper">
      <h1>Project Management</h1>
      {view === "login" ? (
        <>
          <Login onLogin={setUser} />
          <p>
            Need an account?{" "}
            <button className="link" onClick={() => setView("signup")}>
              Sign up
            </button>
          </p>
        </>
      ) : (
        <>
          <Signup onDone={() => setView("login")} />
          <p>
            Already registered?{" "}
            <button className="link" onClick={() => setView("login")}>
              Log in
            </button>
          </p>
        </>
      )}
    </div>
  );
}