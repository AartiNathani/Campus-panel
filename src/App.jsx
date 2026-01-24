import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import CampusPanel from "./routes/CampusPanel";
import QrScanPage from "./routes/QrScanPage";
import LoginPage from "./routes/LoginPage";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        {/* Auth temporarily disabled: redirect login -> panel */}
        <Route path="/login" element={<Navigate to="/" replace />} />

        {/* Public QR routes */}
        <Route path="/qr" element={<QrScanPage />} />
        <Route path="/qr/:id" element={<QrScanPage />} />

        {/* Panel (no auth gate for now) */}
        <Route path="/" element={<CampusPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}