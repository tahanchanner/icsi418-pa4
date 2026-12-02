import { useState } from "react";
import { post } from "../api.js";
import Message from "./Message.jsx";

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [message, setMessage] = useState(null);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.username.trim() || !form.password.trim()) {
      setMessage({ type: "error", text: "Username and password are required." });
      return;
    }

    const { ok, data } = await post("/api/login", form);
    if (!ok) {
      setMessage({ type: "error", text: data.message || "Login failed." });
      return;
    }
    onLogin(data.user);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Log In</h2>
      <label>
        Username
        <input value={form.username} onChange={setField("username")} />
      </label>
      <label>
        Password
        <input type="password" value={form.password} onChange={setField("password")} />
      </label>
      <button type="submit">Log In</button>
      <Message {...(message || {})} />
    </form>
  );
}