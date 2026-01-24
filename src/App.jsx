import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import CampusPanel from "./routes/CampusPanel";
import QrScanPage from "./routes/QrScanPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CampusPanel />} />
        <Route path="/qr" element={<QrScanPage />} />
        <Route path="/qr/:id" element={<QrScanPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}