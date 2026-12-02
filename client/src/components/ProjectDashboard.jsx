import { useCallback, useEffect, useState } from "react";
import { get } from "../api.js";
import CreateProject from "./CreateProject.jsx";
import ManageMembers from "./ManageMembers.jsx";
import UserStories from "./UserStories.jsx";

const TABS = [
  { id: "projects", label: "Projects" },
  { id: "create", label: "Create Project" },
  { id: "members", label: "Manage Members" },
  { id: "backlog", label: "Backlog" },
];

export default function ProjectDashboard({ user, onLogout }) {
  const [tab, setTab] = useState("projects");
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    const { ok, data } = await get("/api/projects");
    if (ok) setProjects(data.projects);
    else setError(data.message || "Could not load projects.");
  }, []);

  const loadUsers = useCallback(async () => {
    const { ok, data } = await get("/api/users");
    if (ok) setUsers(data.users);
    else setError(data.message || "Could not load users.");
  }, []);

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, [loadProjects, loadUsers]);

  return (
    <div className="dashboard">
      <div className="topbar">
        <h1>Project Management</h1>
        <div>
          Signed in as <strong>@{user.username}</strong>{" "}
          <button className="secondary" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="message error">{error}</div>}

      <div className="panel">
        {tab === "projects" && (
          <>
            <h2>All Projects</h2>
            {projects.length === 0 ? (
              <p>No projects yet. Use “Create Project” to add one.</p>
            ) : (
              <div className="project-grid">
                {projects.map((p) => (
                  <div className="project-card" key={p._id}>
                    <h3>{p.name}</h3>
                    <span className="badge">{p.status}</span>
                    <p>{p.description}</p>
                    <p>
                      <strong>Lead:</strong> {p.projectLead?.f_name}{" "}
                      {p.projectLead?.l_name} (@{p.projectLead?.username})
                    </p>
                    <p>
                      <strong>Members:</strong> {p.memberCount}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "create" && (
          <CreateProject
            users={users}
            onCreated={() => {
              loadProjects();
              setTab("projects");
            }}
          />
        )}

        {tab === "members" && (
          <ManageMembers projects={projects} users={users} onChanged={loadProjects} />
        )}

        {tab === "backlog" && <UserStories />}
      </div>
    </div>
  );
}