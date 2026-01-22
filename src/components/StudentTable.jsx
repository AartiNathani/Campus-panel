import { useState } from "react";

export default function StudentTable({ students = [], onEdit, onStatusChange }) {
  const [search, setSearch] = useState("");

  const filtered = students.filter(
    s =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.includes(search)
  );

  const handleStatusChange = (studentId, newStatus) => {
    if (onStatusChange) {
      onStatusChange(studentId, newStatus);
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Search by name or phone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                No students found
              </td>
            </tr>
          ) : (
            filtered.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.phone}</td>
                <td>{s.email}</td>
                <td>
                  <select
                    value={s.status || ""}
                    onChange={(e) => handleStatusChange(s.id, e.target.value)}
                    className="status-dropdown"
                  >
                    <option value="">Select Status</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => onEdit(s)}>Edit</button>
                    <button className="print-btn">Print QR</button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}