import Sidebar from "../components/Sidebar";
import DashboardCards from "../components/DashboardCards";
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
  const searchAbortRef = useRef(null);

  const handleLogout = async () => {
    // Auth is currently disabled; keep this as a simple "Reset" action.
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
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Companies list for checkboxes (works for edit + new student create)
  useEffect(() => {
    if (!selectedDriveId) return;
    (async () => {
      try {
        const res = await getDriveCompaniesList(selectedDriveId);
        if (res?.status) {
          setCompanies(res.data || []);
        } else {
          setCompanies([]);
        }
      } catch (e) {
        // keep console clean for expected 404s on some servers
        console.warn("Companies list fetch failed:", e?.message || e);
        setCompanies([]);
      }
    })();
  }, [selectedDriveId]);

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

  const allCount = students.length;
  const selectedCount = useMemo(
    () => students.filter((s) => s.application?.status === "selected").length,
    [students]
  );
  const rejectedCount = useMemo(
    () => students.filter((s) => s.application?.status === "rejected").length,
    [students]
  );

  const handleSearch = async (q) => {
    if (!q) {
      setStudents([]);
      setSearchError("");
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
      const res = await searchStudents({
        q,
        driveId: selectedDriveId || undefined,
        limit: 20,
        signal: controller.signal,
      });
      if (res?.status) {
        const rows = res.data || [];
        setStudents(rows);
        if (rows.length === 0) {
          // user-friendly message (not a technical error)
          setSearchError("");
        }
      } else {
        setStudents([]);
        // Hide technical backend errors from UI (keep console for debugging)
        if (res?.message && res.message !== "Non-JSON response") {
          console.warn("Search failed:", res);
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

  return (
    <div className="layout">
      <Sidebar
        onAddStudent={() => {
          setCreateInitialData(null);
          refreshCompaniesForDrive(selectedDriveId);
          setShowForm(true);
        }}
        onHelpDesk={() => {
          navigate("/helpdesk");
        }}
      />
      <div className="content">
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ fontWeight: 600, color: "#00395B" }}>Drive:</div>
            <select
              value={selectedDriveId || ""}
              onChange={(e) => setSelectedDriveId(Number(e.target.value) || 0)}
              style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #ddd" }}
            >
              <option value="">Select drive</option>
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} {d.title || d.name || d.drive_name || d.status || ""}
                </option>
              ))}
            </select>
            {!drives.length && (
              <input
                type="number"
                inputMode="numeric"
                placeholder="Enter drive id"
                value={selectedDriveId || ""}
                onChange={(e) => setSelectedDriveId(Number(e.target.value) || 0)}
                style={{
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #ddd",
                  width: 160,
                }}
              />
            )}
          </div>
          <button onClick={handleLogout} style={{ background: "#eee", color: "#333" }}>
            Logout
          </button>
        </div>
        <DashboardCards 
          allCount={allCount}
          selectedCount={selectedCount}
          rejectedCount={rejectedCount}
        />
        <StudentTable 
          students={students} 
          onEdit={handleEditStudent}
          onStatusChange={handleStatusChange}
          onSearch={handleSearch}
          onCreateFromSearch={handleCreateFromSearch}
          onPrintQr={handlePrintQr}
          isSearching={isSearching}
          searchError={searchError}
        />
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