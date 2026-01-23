import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminLogin } from "../api/campusDrive";
import { getAuthToken } from "../api/client";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = useMemo(() => location.state?.from?.pathname || "/", [location.state]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await adminLogin({ email: email.trim(), password });
      if (!res?.status || !getAuthToken()) {
        throw new Error(res?.message || "Login failed");
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.data?.message || err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cvp-login-page">
      <div className="cvp-login-card">
        <div className="cvp-login-header">
          <div className="cvp-login-badge">CVP</div>
          <div>
            <div className="cvp-login-title">Campus Verification Panel</div>
            <div className="cvp-login-subtitle">
              Admin login required
            </div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="cvp-login-form">
          <label className="cvp-label">
            Email
            <input
              className="cvp-input"
              type="email"
              value={email}
              autoComplete="username"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
            />
          </label>

          <label className="cvp-label">
            Password
            <input
              className="cvp-input"
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          {error && <div className="cvp-error">{error}</div>}

          <button className="cvp-login-btn" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

