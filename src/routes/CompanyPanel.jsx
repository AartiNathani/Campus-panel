import Login from "../components/Login";
import StudentTable from "../components/StudentTable";
import { useState } from "react";

export default function CompanyPanel() {
  const [loggedIn, setLoggedIn] = useState(false);

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />;

  return (
    <div className="content">
      <h2>Company Dashboard</h2>
      <p>Vacancies: 10</p>
      <StudentTable />
    </div>
  );
}