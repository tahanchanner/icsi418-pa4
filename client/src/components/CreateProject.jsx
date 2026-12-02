import { useState } from "react";
import { post } from "../api.js";
import Message from "./Message.jsx";

const STATUSES = ["Planning", "Active", "Completed"];
const empty = { name: "", description: "", status: "Planning", projectLeadId: "" };

export default function CreateProject({ users, onCreated }) {
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState(null);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.name.trim() || !form.description.trim() || !form.projectLeadId) {
      setMessage({
        type: "error",
        text: "Name, description, and project lead are required.",
      });
      return;
    }

    const { ok, data } = await post("/api/projects", form);
    if (!ok) {
      setMessage({ type: "error", text: data.message || "Could not create project." });
      return;
    }

    setMessage({ type: "success", text: data.message });
    setForm(empty);
    onCreated();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Create Project</h2>
      <label>
        Project name
        <input value={form.name} onChange={setField("name")} />
      </label>
      <label>
        Description
        <textarea rows={3} value={form.description} onChange={setField("description")} />
      </label>
      <label>
        Status
        <select value={form.status} onChange={setField("status")}>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Project lead
        <select value={form.projectLeadId} onChange={setField("projectLeadId")}>
          <option value="">-- Select a registered user --</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>
              {u.f_name} {u.l_name} (@{u.username})
            </option>
          ))}
        </select>
      </label>
      <button type="submit">Create Project</button>
      <Message {...(message || {})} />
    </form>
  );
}