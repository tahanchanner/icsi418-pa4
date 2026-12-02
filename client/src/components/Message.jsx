export default function Message({ type, text }) {
  if (!text) return null;
  return (
    <div className={`message ${type === "error" ? "error" : "success"}`} role="alert">
      {text}
    </div>
  );
}