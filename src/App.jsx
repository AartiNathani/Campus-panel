import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import CampusPanel from "./routes/CampusPanel";
import HelpDesk from "./routes/HelpDesk";
import QrScanPage from "./routes/QrScanPage";
import LoginPage from "./routes/LoginPage";
import { getAuthToken } from "./api/client";

function RequireAuth({ children }) {
  const location = useLocation();
  const token = getAuthToken();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

function RootEntry() {
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const id = query.get("id")?.trim();

  // Public phone QR: ?id=... — no login (same origin as panel; Apache serves index.html)
  if (id) {
    return <QrScanPage />;
  }

  return (
    <RequireAuth>
      <CampusPanel />
    </RequireAuth>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Public QR landing (no auth) */}
        <Route path="/verify-student" element={<QrScanPage />} />
        <Route path="/qr" element={<QrScanPage />} />

        <Route path="/" element={<RootEntry />} />
        <Route
          path="/helpdesk"
          element={
            <RequireAuth>
              <HelpDesk />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}