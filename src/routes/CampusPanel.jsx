import StudentTable from "../components/StudentTable";
import StudentForm from "../components/StudentForm";
import PrintQrModal from "../components/PrintQrModal";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { setAuthToken } from "../api/client";
import {
  createCampusApplication,
  createCampusStudentProfile,
  getCampusDrives,
  getDriveCompaniesList,
  helpDeskLogout,
  markQrPrinted,
  searchStudents,
  updateApplicationPreferences,
  updateApplicationStatus,
} from "../api/campusDrive";

export default function CampusPanel() {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [createInitialData, setCreateInitialData] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [students, setStudents] = useState([]);
  const [drives, setDrives] = useState([]);
  const [selectedDriveId, setSelectedDriveId] = useState(
    Number(localStorage.getItem("jobsahi_selected_drive_id") || 0)
  );
  const [companies, setCompanies] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [printStudent, setPrintStudent] = useState(null);
  const [isDriveMenuOpen, setIsDriveMenuOpen] = useState(false);
  const [driveQuery, setDriveQuery] = useState("");
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const searchAbortRef = useRef(null);
  const driveMenuRef = useRef(null);

  const handleLogout = async () => {
    // Clears help-desk token; RequireAuth in App.jsx will send user to /login.
    try {
      await helpDeskLogout();
    } catch (e) {
      // ignore
    }
    setAuthToken("");
    setSearchError("");
    setStudents([]);
    setDrives([]);
    setCompanies([]);
    navigate("/", { replace: true });
  };

  useEffect(() => {
    if (!selectedDriveId) return;
    localStorage.setItem("jobsahi_selected_drive_id", String(selectedDriveId));
  }, [selectedDriveId]);

  useEffect(() => {
  if (selectedDriveId && lastQuery) {
    handleSearch(lastQuery);
  }
}, [selectedDriveId]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!driveMenuRef.current) return;
      if (!driveMenuRef.current.contains(event.target)) {
        setIsDriveMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const refreshCompaniesForDrive = async (driveId) => {
    const did = Number(driveId || 0);
    if (!did) return;
    try {
      const res = await getDriveCompaniesList(did);
      if (res?.status) setCompanies(res.data || []);
    } catch (e) {
      console.warn("Companies refresh failed:", e?.message || e);
    }
  };

  // Load drives list (required for correct company list + create/update flows)
  useEffect(() => {
    (async () => {
      try {
        setIsInitialLoading(true);
        const res = await getCampusDrives();
        if (res?.status) {
          const list = res.data || [];
          setDrives(list);
          if (!selectedDriveId && list.length > 0) {
            setSelectedDriveId(Number(list[0].id));
          }
        } else {
          setDrives([]);
        }
      } catch (e) {
        console.error(e);
        setDrives([]);
      } finally {
        setIsInitialLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // NOTE: companies are fetched lazily only when opening add/edit forms.
  // This avoids an unnecessary API call on initial page load.

  const handleAddStudent = (newStudent) => {
    // Kept for backwards compatibility; new flow uses async API below.
    setStudents((prev) => [...prev, newStudent]);
    setShowForm(false);
  };

  const handleEditStudent = (student) => {
    const driveFromStudent = Number(student?.application?.drive_id || selectedDriveId || 0);
    if (driveFromStudent && driveFromStudent !== Number(selectedDriveId || 0)) {
      setSelectedDriveId(driveFromStudent);
    }
    // Pull latest company meta (incl. capp) so UI reflects DB changes without full page refresh
    refreshCompaniesForDrive(driveFromStudent || selectedDriveId);
    setEditingStudent(student);
  };

  const handleUpdateStudent = async (updatedStudent) => {
    if (!editingStudent) return;

    const prefs = updatedStudent?.preferences || [];
    const application_id = editingStudent?.application?.application_id;
    const isPlacedLocked = Number(editingStudent?.application?.isPlaced || 0) === 1;

    if (isPlacedLocked) {
      setSearchError("Student is already placed. Preferences cannot be changed.");
      return;
    }

    try {
      // If application exists, use update endpoint (returns names)
      if (application_id) {
        const res = await updateApplicationPreferences({
          application_id,
          preferences: prefs,
        });
        if (!res?.status) throw new Error(res?.message || "Failed to update preferences");

        const updatedPrefs = res.data?.preferences || [];
        setStudents((prev) =>
          prev.map((s) =>
            s.student_id === editingStudent.student_id
              ? {
                  ...s,
                  application: {
                    ...(s.application || {}),
                    preferences: updatedPrefs,
                    application_preference: res.data?.application_preference || s.application?.application_preference,
                    updated_at: res.data?.updated_at || s.application?.updated_at,
                  },
                }
              : s
          )
        );
      } else {
        // If no application yet, create/update application for this drive
        const sid =
          editingStudent.sid ||
          (editingStudent.user_id ? Number(editingStudent.student_id) : undefined);
        const c_sid =
          editingStudent.c_sid ||
          (!editingStudent.user_id ? Number(editingStudent.student_id) : undefined);
        const res = await createCampusApplication({
          sid,
          c_sid,
          drive_id: selectedDriveId,
          preferences: prefs,
        });
        if (!res?.status) throw new Error(res?.message || "Failed to save preferences");
        // Refresh to pull application_id + names via search endpoint
        if (lastQuery) await handleSearch(lastQuery);
      }

      setEditingStudent(null);
    } catch (e) {
      setSearchError(e?.data?.message || e?.message || "Failed to update preferences");
    }
  };

  const handleStatusChange = (studentId, newStatus) => {
    const st = students.find((s) => s.student_id === studentId);
    const application_id = st?.application?.application_id;
    if (!application_id) {
      setSearchError("No application found for this student (select a drive and ensure application exists)");
      return;
    }

    (async () => {
      try {
        const res = await updateApplicationStatus({ application_id, status: newStatus });
        if (!res?.status) throw new Error(res?.message || "Failed to update status");
        setStudents((prev) =>
          prev.map((s) =>
            s.student_id === studentId
              ? { ...s, application: { ...(s.application || {}), status: newStatus } }
              : s
          )
        );
      } catch (e) {
        setSearchError(e?.data?.message || e?.message || "Failed to update status");
      }
    })();
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingStudent(null);
    setCreateInitialData(null);
  };

  const selectedDrive = drives.find((d) => Number(d.id) === Number(selectedDriveId));
  const driveTotalApplications = Number(
    selectedDrive?.total_applications ??
      selectedDrive?.total_application ??
      selectedDrive?.total_students ??
      selectedDrive?.applications_count ??
      NaN
  );
  const allCount = Number.isFinite(driveTotalApplications)
    ? driveTotalApplications
    : students.length;
  const driveTotalPrints = Number(
    selectedDrive?.total_prints ??
      selectedDrive?.total_qr_prints ??
      selectedDrive?.printed_count ??
      NaN
  );
  const totalPrintedCount = Number.isFinite(driveTotalPrints)
    ? driveTotalPrints
    : students.filter((s) => Number(s?.application?.qr_printed || 0) === 1).length;

  const handleSearch = async (q) => {
    if (!q) {
      setStudents([]);
      setSearchError("");
      return;
    }
    if (!selectedDriveId) {
      setStudents([]);
      setSearchError("Please select a drive/campus first.");
      return;
    }
    setLastQuery(q);
    // Cancel previous in-flight search to avoid piling requests
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setIsSearching(true);
    setSearchError("");
    try {
      const runSearch = async (queryText) =>
        searchStudents({
          q: queryText,
          driveId: selectedDriveId,
          limit: 50,
          signal: controller.signal,
        });

      const baseRes = await runSearch(q);
      if (baseRes?.status) {
        let mergedRows = baseRes.data || [];

        // Fallback for strict/case-sensitive backends:
        // retry with lowercase/uppercase + wildcard variants and merge rows.
        if (mergedRows.length === 0 && /[a-zA-Z]/.test(q)) {
          const parts = String(q).trim().split(/\s+/).filter(Boolean);
          const firstToken = parts[0] || "";
          const variants = [q.toLowerCase(), q.toUpperCase(), `%${q}%`, `${q}%`, firstToken, `${firstToken}%`].filter(
            (v, i, arr) => v !== q && arr.indexOf(v) === i
          );
          for (const variant of variants) {
            const retryRes = await runSearch(variant);
            if (retryRes?.status && Array.isArray(retryRes.data)) {
              mergedRows = mergedRows.concat(retryRes.data);
            }
          }
        }

        const dedupedRows = [];
        const seen = new Set();
        for (const row of mergedRows) {
          const key = String(row?.application?.application_id || `${row?.user_id ?? "c"}-${row?.student_id ?? ""}`);
          if (seen.has(key)) continue;
          seen.add(key);
          dedupedRows.push(row);
        }

        // Strict drive filter when drive_id is available in payload.
        // Some backends omit drive_id in search rows but already apply drive_id server-side.
        const rowsWithDriveMeta = dedupedRows.filter((row) =>
          Number.isFinite(Number(row?.application?.drive_id ?? row?.drive_id))
        );
        const rows =
          rowsWithDriveMeta.length > 0
            ? dedupedRows.filter(
                (row) => Number(row?.application?.drive_id ?? row?.drive_id ?? 0) === Number(selectedDriveId)
              )
            : dedupedRows;
        setStudents(rows);
        if (rows.length === 0) {
          // user-friendly message (not a technical error)
          setSearchError("");
        }
      } else {
        setStudents([]);
        // Hide technical backend errors from UI (keep console for debugging)
        if (baseRes?.message && baseRes.message !== "Non-JSON response") {
          console.warn("Search failed:", baseRes);
        }
        setSearchError("");
      }
    } catch (e) {
      // Ignore aborted requests (newer search started)
      if (e?.name === "AbortError") return;
      setStudents([]);
      console.error("Search error:", e);
      setSearchError("");
    } finally {
      // Only end loading state if this is the latest controller
      if (searchAbortRef.current === controller) {
        setIsSearching(false);
        searchAbortRef.current = null;
      }
    }
  };

  const handlePrintQr = (student) => {
    // Open modal for QR generation/printing
    console.log("Opening QR modal for student:", student);
    console.log("Student application preference ID:", student?.application?.application_preference?.id);
    setPrintStudent(student);
  };

  const handlePrinted = async (payload) => {
    const application_id = payload?.application_id;
    if (!application_id) return;

    // Mark printed only via backend (present=1 in campus_application_preference).
    // UI should disable only when backend confirms / next fetch reflects it.
    try {
      const res = await markQrPrinted({ application_id });
      if (res?.status) {
        // Update row from backend response (authoritative)
        setStudents((prev) =>
          prev.map((s) =>
            s.application?.application_id === application_id
              ? {
                  ...s,
                  application: {
                    ...(s.application || {}),
                    qr_printed: Number(res.data?.qr_printed || 1),
                    qr_printed_at: res.data?.qr_printed_at || s.application?.qr_printed_at,
                  },
                }
              : s
          )
        );
      }
    } catch (e) {
      // No local override; keep button enabled if backend failed.
      console.warn("markQrPrinted failed:", e?.message || e);
    }
  };

  const guessPrefillFromQuery = (q) => {
    const query = String(q || "").trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneLike = query.replace(/\D/g, "");
    if (emailRegex.test(query)) return { name: "", email: query, phone: "" };
    if (phoneLike.length >= 7) return { name: "", email: "", phone: phoneLike.slice(0, 10) };
    return { name: query, email: "", phone: "" };
  };

  const handleCreateFromSearch = (q) => {
    setCreateInitialData(guessPrefillFromQuery(q));
    refreshCompaniesForDrive(selectedDriveId);
    setShowForm(true);
  };

  const handleCreateStudent = async (payload) => {
    // payload: {name, email, phone, preferences:[campus_drive_company_id]}
    if (!selectedDriveId) {
      setSearchError("Please select a drive first");
      return;
    }
    try {
      const created = await createCampusStudentProfile({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
      });
      if (!created?.status) throw new Error(created?.message || "Failed to create student");

      const c_sid = created.data?.c_sid;
      const app = await createCampusApplication({
        c_sid,
        drive_id: selectedDriveId,
        preferences: payload.preferences,
      });
      if (!app?.status) throw new Error(app?.message || "Failed to save preferences");

      setShowForm(false);
      setCreateInitialData(null);
      const refreshQ = payload.email || payload.phone || payload.name;
      if (refreshQ) {
        await handleSearch(refreshQ);
      }
    } catch (e) {
      setSearchError(e?.data?.message || e?.message || "Failed to create student");
    }
  };

  const formatDriveLabel = (drive) => {
    const rawTitle = String(drive?.title || drive?.name || drive?.drive_name || drive?.status || "").trim();
    return rawTitle.replace(/\s*\|\s*/g, " • ");
  };

  const selectedDriveLabel = selectedDrive ? formatDriveLabel(selectedDrive) : "Select drive";
  const filteredDrives = useMemo(() => {
    const q = driveQuery.trim().toLowerCase();
    if (!q) return drives;
    return drives.filter((d) =>
      String(d.title || d.name || d.drive_name || d.status || "")
        .toLowerCase()
        .includes(q)
    );
  }, [drives, driveQuery]);

  return (
    <div className="panel-page">
      <div className="panel-topbar">
        <div className="panel-topbar-content">
          <div>
            <h1>Campus Verification</h1>
            <p>QR Generate</p>
          </div>
          <button className="panel-logout-btn topbar-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
      <div className="content panel-main-content">
        {isInitialLoading ? (
          <div className="panel-loading-wrap">
            <div className="panel-loader" />
            <div className="panel-loading-text">Loading...</div>
          </div>
        ) : (
          <>
        <div className="panel-header">
          <div className="drive-picker">
            <label className="drive-label" htmlFor="drive-select">
              Select Drive
            </label>
            <div className="drive-control-row" ref={driveMenuRef}>
              <button
                type="button"
                id="drive-select"
                className="drive-select custom-drive-trigger"
                onClick={() => setIsDriveMenuOpen((v) => !v)}
                title={selectedDriveLabel}
              >
                {selectedDrive ? (
                  <span className="drive-trigger-text">
                    <span className="drive-id-badge">Drive {selectedDrive.id}</span>
                    <span className="drive-title-text">{selectedDriveLabel}</span>
                  </span>
                ) : (
                  <span className="drive-trigger-text">Select drive</span>
                )}
              </button>
              {isDriveMenuOpen && (
                <div className="drive-menu">
                  <div className="drive-menu-search-wrap">
                    <svg
                      className="drive-menu-search-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <line x1="16.65" y1="16.65" x2="21" y2="21" />
                    </svg>
                    <input
                      type="text"
                      className="drive-menu-search"
                      placeholder="Search drive..."
                      value={driveQuery}
                      onChange={(e) => setDriveQuery(e.target.value)}
                    />
                  </div>
                  <div className="drive-menu-list">
                    {filteredDrives.length === 0 ? (
                      <div className="drive-menu-empty">No drive found</div>
                    ) : (
                      filteredDrives.map((d) => (
                        <button
                          type="button"
                          key={d.id}
                          className={`drive-menu-item ${Number(d.id) === Number(selectedDriveId) ? "active" : ""}`}
                          onClick={() => {
                            setSelectedDriveId(Number(d.id) || 0);
                            setIsDriveMenuOpen(false);
                          }}
                          title={String(d.title || d.name || d.drive_name || d.status || "")}
                        >
                          <span className="drive-menu-item-content">
                            <span className="drive-id-badge">Drive {d.id}</span>
                            <span className="drive-title-text">{formatDriveLabel(d)}</span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
              {!drives.length && (
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Enter drive id"
                  value={selectedDriveId || ""}
                  onChange={(e) => setSelectedDriveId(Number(e.target.value) || 0)}
                  className="drive-id-input"
                />
              )}
            </div>
            <div className="drive-hints-row">
              <div className="drive-hint">Total Applications: {allCount}</div>
              <div className="drive-hint">Total Prints: {totalPrintedCount}</div>
            </div>
          </div>
        </div>
        <div className="main-surface">
          <StudentTable 
            students={students} 
            onEdit={handleEditStudent}
            onSearch={handleSearch}
            onCreateFromSearch={handleCreateFromSearch}
            onPrintQr={handlePrintQr}
            isSearching={isSearching}
            searchError={searchError}
          />
        </div>
          </>
        )}
      </div>
      {showForm && (
        <StudentForm 
          onClose={handleCloseForm} 
          onSave={handleCreateStudent}
          initialData={createInitialData}
          companies={companies}
        />
      )}
      {editingStudent && (
        <StudentForm 
          onClose={handleCloseForm} 
          onSave={handleUpdateStudent}
          initialData={editingStudent}
          isEditMode={true}
          companies={companies}
        />
      )}

      {printStudent && (
        <PrintQrModal
          student={printStudent}
          onClose={() => setPrintStudent(null)}
          onPrinted={handlePrinted}
        />
      )}
    </div>
  );
}