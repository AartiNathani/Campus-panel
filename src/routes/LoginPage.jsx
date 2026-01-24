import { useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { helpDeskLogin } from "../api/campusDrive";
import { getAuthToken } from "../api/client";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = useMemo(() => location.state?.from?.pathname || "/", [location.state]);

  const [deskId, setDeskId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const token = getAuthToken();
  if (token) return <Navigate to={from} replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await helpDeskLogin({ desk_id: deskId.trim(), password });
      if (!res?.status || !res?.token) {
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
            <div className="cvp-login-subtitle">Login required</div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="cvp-login-form">
          <label className="cvp-label">
            Desk ID
            <input
              className="cvp-input"
              type="text"
              value={deskId}
              autoComplete="username"
              onChange={(e) => setDeskId(e.target.value)}
              placeholder="Enter Desk ID"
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
              placeholder="Password"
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
