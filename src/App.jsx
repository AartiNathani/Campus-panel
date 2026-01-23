import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import CampusPanel from "./routes/CampusPanel";
import HelpDesk from "./routes/HelpDesk";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CampusPanel />} />
        <Route path="/helpdesk" element={<HelpDesk />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}