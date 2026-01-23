import { useState } from "react";

export default function Login({ onLogin, title = "Login" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="login">
      <h3 style={{ marginBottom: 12 }}>{title}</h3>
      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button onClick={() => onLogin?.({ email, password })}>Login</button>
    </div>
  );
}