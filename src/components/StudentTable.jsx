import { useEffect, useMemo, useRef, useState } from "react";

export default function StudentTable({
  students = [],
  onEdit,
  onStatusChange,
  onSearch,
  onCreateFromSearch,
  onPrintQr,
  isSearching = false,
  searchError = "",
}) {
  const [search, setSearch] = useState("");
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    const q = search.trim();
    if (!onSearchRef.current) return;

    const t = setTimeout(() => {
      onSearchRef.current?.(q);
    }, 1000); // run search 1s after typing stops
    return () => clearTimeout(t);
  }, [search]);

  const filtered = useMemo(() => {
    // When backend search is wired, parent will pass `students` already filtered.
    // Fallback local filter if onSearch not provided.
    if (onSearch) return students;
    return students.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (s.phone || "").includes(search) ||
        (s.email || "").toLowerCase().includes(search.toLowerCase())
    );
  }, [students, search, onSearch]);

  const handleStatusChange = (studentId, newStatus) => {
    if (onStatusChange) {
      onStatusChange(studentId, newStatus);
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Search by name / phone / email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {!search.trim() ? (
        <div className="default-message">
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: '#666'
          }}>
            <div style={{
              fontSize: '48px',
              marginBottom: '20px',
              opacity: 0.5
            }}>
              🔍
            </div>
            <h3 style={{
              fontSize: '24px',
              fontWeight: '500',
              color: '#00395B',
              marginBottom: '10px'
            }}>
              Search for Student
            </h3>
            <p style={{
              fontSize: '16px',
              color: '#666',
              margin: 0
            }}>
              Enter student name or phone number to view their details
            </p>
          </div>
        </div>
      ) : (
        <>
          {isSearching && (
            <div style={{ padding: "10px 0", color: "#666", fontSize: 14 }}>
              Searching...
            </div>
          )}
          {/* Intentionally hide raw backend/technical errors for a cleaner UI */}
          {filtered.length === 0 && !isSearching && onCreateFromSearch && (
            <div style={{ padding: "10px 0 18px" }}>
              <div style={{ color: "#666", fontSize: 14, marginBottom: 10 }}>
                No student found for: <strong>{search.trim()}</strong>
              </div>
              <button onClick={() => onCreateFromSearch(search.trim())} className="print-btn">
                Register New Student
              </button>
            </div>
          )}
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Status</th>
                <th>Preference</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    No students found
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={`${s.user_id ?? "c"}-${s.student_id}`}>
                    <td>{s.user_name || "-"}</td>
                    <td>{s.phone_number || "-"}</td>
                    <td>{s.email || "-"}</td>
                    <td>
                      {/* Read-only status (comes from DB). No editing from UI. */}
                      <span style={{ fontWeight: 600, color: "#00395B" }}>
                        {s.application?.status ? String(s.application.status) : "-"}
                      </span>
                    </td>
                    <td>
                      <select
                        className="preference-dropdown"
                        defaultValue=""
                        onChange={(e) => {
                          e.target.value = "";
                        }}
                      >
                        <option value="" disabled>
                          {s.application?.preferences?.filter(p => p.company_name).length > 0
                            ? `${s.application.preferences.filter(p => p.company_name).length} preferences`
                            : "No preferences"}
                        </option>
                        {s.application?.preferences?.map((p) => (
                          <option
                            key={p.preference_number}
                            value={p.campus_drive_company_id || ""}
                            disabled={!p.company_name}
                          >
                            {p.preference_number}. {p.company_name || "—"}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => onEdit(s)}>Edit</button>
                        <button
                          className="print-btn"
                          onClick={() => onPrintQr?.(s)}
                          title={
                            Number(s.application?.qr_printed || 0) === 1
                              ? "Already printed (click to re-print)"
                              : "Print QR"
                          }
                        >
                          {Number(s.application?.qr_printed || 0) === 1
                            ? "Already Printed"
                            : "Print QR"}
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}