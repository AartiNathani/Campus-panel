import { BrowserRouter, Routes, Route } from "react-router-dom";
import CampusPanel from "./routes/CampusPanel";
import CompanyPanel from "./routes/CompanyPanel";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CampusPanel />} />
        <Route path="/company" element={<CompanyPanel />} />
      </Routes>
    </BrowserRouter>
  );
}