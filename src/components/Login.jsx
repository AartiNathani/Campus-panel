export default function Login({ onLogin }) {
  return (
    <div className="login">
      <input placeholder="Company ID" />
      <input placeholder="Password" type="password" />
      <button onClick={onLogin}>Login</button>
    </div>
  );
}