import { useEffect, useMemo, useRef, useState } from "react";

export default function StudentTable({
  students = [],
  onEdit,
  onSearch,
  onCreateFromSearch,
  onPrintQr,
  isSearching = false,
  searchError = "",
}) {
  const [search, setSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const onSearchRef = useRef(onSearch);
  const typingTimerRef = useRef(null);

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

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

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

  const showInitialEmpty = !search.trim();
  const showSearchingRow = search.trim() && (isTyping || isSearching);
  const showNoResult = search.trim() && !showSearchingRow && filtered.length === 0;

  return (
    <div className="student-table-section">
      <div className="student-search-wrap">
        <svg className="student-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <line x1="16.65" y1="16.65" x2="21" y2="21" />
        </svg>
        <input
          type="text"
          placeholder="Search by student name or phone number"
          value={search}
          onChange={(e) => {
            const next = e.target.value;
            setSearch(next);
            setIsTyping(true);
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
            typingTimerRef.current = setTimeout(() => setIsTyping(false), 1000);
            if (!next.trim()) setIsTyping(false);
          }}
          className="student-search-input"
        />
      </div>

      {searchError && <div className="search-error">{searchError}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {showSearchingRow ? (
              <tr className="searching-row">
                <td colSpan="4" className="empty-table-cell searching-cell">
                  <div className="default-message-content">
                    <h3>Searching...</h3>
                    <p>Please wait while we find matching students.</p>
                  </div>
                </td>
              </tr>
            ) : (showInitialEmpty || showNoResult) ? (
              <tr>
                <td colSpan="4" className="empty-table-cell">
                  <div className="default-message-content">
                    <svg className="default-message-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <circle cx="11" cy="11" r="7" />
                      <line x1="16.65" y1="16.65" x2="21" y2="21" />
                    </svg>
                    <h3>{showInitialEmpty ? "Start Searching" : "No Student Found"}</h3>
                    <p>
                      {showInitialEmpty
                        ? "Enter student name or phone number to view results"
                        : `No results found for "${search.trim()}".`}
                    </p>
                    {showNoResult && onCreateFromSearch && (
                      <button
                        onClick={() => onCreateFromSearch(search.trim())}
                        className="print-btn no-result-register-btn"
                      >
                        Register New Student
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={`${s.user_id ?? "c"}-${s.student_id}`}>
                  <td>{s.user_name || "-"}</td>
                  <td>{s.phone_number || "-"}</td>
                  <td>{s.email || "-"}</td>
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
      </div>
    </div>
  );
}