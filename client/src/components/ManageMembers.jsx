import { useEffect, useState } from "react";
import { get, post, del } from "../api.js";
import Message from "./Message.jsx";

export default function ManageMembers({ projects, users, onChanged }) {
  const [projectId, setProjectId] = useState("");
  const [members, setMembers] = useState([]);
  const [userToAdd, setUserToAdd] = useState("");
  const [message, setMessage] = useState(null);

  async function loadMembers(id) {
    const { ok, data } = await get(`/api/projects/${id}/members`);
    if (ok) setMembers(data.members);
    else setMessage({ type: "error", text: data.message || "Could not load members." });
  }

  useEffect(() => {
    setMembers([]);
    setUserToAdd("");
    setMessage(null);
    if (projectId) loadMembers(projectId);
  }, [projectId]);

  const memberIds = new Set(members.map((m) => m._id));
  const available = users.filter((u) => !memberIds.has(u._id));

  async function handleAdd() {
    if (!userToAdd) {
      setMessage({ type: "error", text: "Please select a user to add." });
      return;
    }
    const { ok, data } = await post(`/api/projects/${projectId}/members`, {
      userId: userToAdd,
    });
    setMessage({
      type: ok ? "success" : "error",
      text: data.message || (ok ? "Member added." : "Could not add member."),
    });
    if (ok) {
      setUserToAdd("");
      await loadMembers(projectId);
      onChanged();
    }
  }

  async function handleRemove(member) {
    if (!window.confirm(`Remove ${member.username} from this project?`)) return;

    const { ok, data } = await del(`/api/projects/${projectId}/members/${member._id}`);
    // Shows the backend's message, including the "reassign, unassign, or delete" rule.
    setMessage({
      type: ok ? "success" : "error",
      text: data.message || (ok ? "Member removed." : "Could not remove member."),
    });
    if (ok) {
      await loadMembers(projectId);
      onChanged();
    }
  }

  return (
    <div>
      <h2>Manage Members</h2>

      <label>
        Project
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">-- Select a project --</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <Message {...(message || {})} />

      {projectId && (
        <>
          <h3>Current members</h3>
          <ul className="member-list">
            {members.map((m) => (
              <li key={m._id}>
                <span>
                  {m.f_name} {m.l_name} (@{m.username}){" "}
                  {m.isLead && <span className="badge">Project Lead</span>}
                </span>
                {!m.isLead && (
                  <button className="danger" onClick={() => handleRemove(m)}>
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>

          <h3>Add a member</h3>
          <div className="add-row">
            <select value={userToAdd} onChange={(e) => setUserToAdd(e.target.value)}>
              <option value="">-- Select a registered user --</option>
              {available.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.f_name} {u.l_name} (@{u.username})
                </option>
              ))}
            </select>
            <button onClick={handleAdd}>Add</button>
          </div>
        </>
      )}
    </div>
  );
}