import { Fragment, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const PRIORITIES = ["High", "Medium", "Low"];
const STATUSES = ["To Do", "In Progress", "Done"];
const emptyForm = {
  title: "",
  description: "",
  priority: "",
  status: "To Do",
  assigned_user_id: "",
};

async function request(path, options = {}) {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { message: "Could not reach the server." } };
  }
}

const personLabel = (u) =>
  u ? `${u.f_name} ${u.l_name} (@${u.username})` : "Unassigned";

export default function UserStories() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [stories, setStories] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formMode, setFormMode] = useState(null); // null | "create" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState(null);

  function closeForm() {
    setFormMode(null);
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  }

  // Load the project list once.
  useEffect(() => {
    (async () => {
      const { ok, data } = await request("/api/projects");
      if (ok) setProjects(data.projects);
      else
        setMessage({
          type: "error",
          text: data.message || "Could not load projects.",
        });
    })();
  }, []);

  // Switching projects: clear details and form, then load ONLY that project's data.
  useEffect(() => {
    setStories([]);
    setMembers([]);
    setOpenId(null);
    closeForm();
    if (!projectId) return;

    let cancelled = false;
    setLoading(true);
    Promise.all([
      request(`/api/projects/${projectId}/stories`),
      request(`/api/projects/${projectId}/members`),
    ]).then(([s, m]) => {
      if (cancelled) return; // ignore stale responses from a previous project
      if (s.ok) setStories(s.data.stories);
      else
        setMessage({
          type: "error",
          text: s.data.message || "Could not load stories.",
        });
      if (m.ok) setMembers(m.data.members);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  async function refreshStories() {
    const { ok, data } = await request(`/api/projects/${projectId}/stories`);
    if (ok) setStories(data.stories);
  }

  function handleProjectChange(e) {
    setMessage(null);
    setProjectId(e.target.value);
  }

  function startCreate() {
    setMessage(null);
    setForm(emptyForm);
    setErrors({});
    setEditingId(null);
    setFormMode("create");
  }

  function startEdit(story) {
    setMessage(null);
    setForm({
      title: story.title,
      description: story.description,
      priority: story.priority,
      status: story.status,
      assigned_user_id: story.assigned_user_id || "",
    });
    setErrors({});
    setEditingId(story._id);
    setFormMode("edit");
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (!form.description.trim()) e.description = "Description is required.";
    if (!PRIORITIES.includes(form.priority))
      e.priority = "Please choose a priority.";
    return e;
  }

  async function handleSave(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      assigned_user_id: form.assigned_user_id || null,
    };

    const result =
      formMode === "edit"
        ? await request(`/api/stories/${editingId}`, {
            method: "PUT",
            body: JSON.stringify({ ...payload, status: form.status }),
          })
        : await request(`/api/projects/${projectId}/stories`, {
            method: "POST",
            body: JSON.stringify(payload),
          });

    if (!result.ok) {
      setMessage({
        type: "error",
        text: result.data.message || "Could not save story.",
      });
      return;
    }
    setMessage({ type: "success", text: result.data.message });
    closeForm();
    await refreshStories();
  }

  async function handleDelete(story) {
    if (
      !window.confirm(
        `Delete the story "${story.title}"? This cannot be undone.`
      )
    )
      return;

    const { ok, data } = await request(`/api/stories/${story._id}`, {
      method: "DELETE",
    });
    if (!ok) {
      setMessage({
        type: "error",
        text: data.message || "Could not delete story.",
      });
      return;
    }
    if (openId === story._id) setOpenId(null);
    if (editingId === story._id) closeForm();
    setMessage({ type: "success", text: data.message });
    await refreshStories();
  }

  const setField = (name) => (e) =>
    setForm({ ...form, [name]: e.target.value });

  return (
    <section className="stories">
      <h2>Project Backlog</h2>

      <label>
        Project
        <select value={projectId} onChange={handleProjectChange}>
          <option value="">-- Select a project --</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      {message && (
        <div
          role="alert"
          className={`message ${message.type === "error" ? "error" : "success"}`}
        >
          {message.text}
        </div>
      )}

      {projectId && (
        <>
          {!formMode && (
            <p>
              <button type="button" onClick={startCreate}>
                + New User Story
              </button>
            </p>
          )}

          {formMode && (
            <form onSubmit={handleSave} noValidate className="story-form">
              <h3>
                {formMode === "edit" ? "Edit User Story" : "New User Story"}
              </h3>

              <label>
                Title
                <input value={form.title} onChange={setField("title")} />
              </label>
              {errors.title && (
                <small style={{ color: "#b00020" }}>{errors.title}</small>
              )}

              <label>
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={setField("description")}
                  placeholder="As a [type of user], I want [goal], so that [benefit]."
                />
              </label>
              {errors.description && (
                <small style={{ color: "#b00020" }}>{errors.description}</small>
              )}

              <label>
                Priority
                <select value={form.priority} onChange={setField("priority")}>
                  <option value="">-- Select --</option>
                  {PRIORITIES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              {errors.priority && (
                <small style={{ color: "#b00020" }}>{errors.priority}</small>
              )}

              {formMode === "edit" && (
                <label>
                  Status
                  <select value={form.status} onChange={setField("status")}>
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Assigned Member
                <select
                  value={form.assigned_user_id}
                  onChange={setField("assigned_user_id")}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {personLabel(m)}
                      {m.isLead ? " – Lead" : ""}
                    </option>
                  ))}
                </select>
              </label>

              <p>
                <button type="submit">
                  {formMode === "edit" ? "Save Changes" : "Create Story"}
                </button>{" "}
                <button type="button" className="secondary" onClick={closeForm}>
                  Cancel
                </button>
              </p>
            </form>
          )}

          {loading ? (
            <p>Loading backlog…</p>
          ) : stories.length === 0 ? (
            <p>
              This project has no user stories yet. Click “New User Story” to
              add one.
            </p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stories.map((s) => (
                  <Fragment key={s._id}>
                    <tr>
                      <td>{s.title}</td>
                      <td>{s.priority}</td>
                      <td>{s.status}</td>
                      <td>{personLabel(s.assignedUser)}</td>
                      <td>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() =>
                            setOpenId(openId === s._id ? null : s._id)
                          }
                        >
                          {openId === s._id ? "Hide" : "Details"}
                        </button>{" "}
                        <button type="button" onClick={() => startEdit(s)}>
                          Edit
                        </button>{" "}
                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleDelete(s)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                    {openId === s._id && (
                      <tr>
                        <td
                          colSpan={5}
                          style={{ background: "#f4f4f4", padding: "8px" }}
                        >
                          <strong>Description:</strong> {s.description}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}