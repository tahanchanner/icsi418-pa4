import { useState } from "react";
import { post } from "../api.js";
import Message from "./Message.jsx";

const empty = { f_name: "", l_name: "", username: "", password: "" };

export default function Signup({ onDone }) {
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState(null);

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();

    if (Object.values(form).some((v) => !v.trim())) {
      setMessage({ type: "error", text: "All fields are required." });
      return;
    }

    const { ok, data } = await post("/api/signup", form);
    if (!ok) {
      setMessage({ type: "error", text: data.message || "Signup failed." });
      return;
    }

    setMessage({ type: "success", text: data.message });
    setForm(empty);
    setTimeout(onDone, 1200);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Sign Up</h2>
      <label>
        First name
        <input value={form.f_name} onChange={setField("f_name")} />
      </label>
      <label>
        Last name
        <input value={form.l_name} onChange={setField("l_name")} />
      </label>
      <label>
        Username
        <input value={form.username} onChange={setField("username")} />
      </label>
      <label>
        Password
        <input type="password" value={form.password} onChange={setField("password")} />
      </label>
      <button type="submit">Create Account</button>
      <Message {...(message || {})} />
    </form>
  );
}