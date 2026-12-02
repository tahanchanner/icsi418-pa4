const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, method = "GET", body) {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { success: false, message: "Could not reach the server." },
    };
  }
}

export const get = (path) => request(path, "GET");
export const post = (path, body) => request(path, "POST", body);
export const put = (path, body) => request(path, "PUT", body);
export const del = (path) => request(path, "DELETE");