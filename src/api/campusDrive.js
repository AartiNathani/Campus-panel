import { api, setAuthToken } from "./client";

export async function adminLogin({ email, password }) {
  const res = await api.post("/auth/login.php", { body: { email, password } });
  if (res?.status && res?.token) {
    setAuthToken(res.token);
  }
  return res;
}

export async function getCampusDrives({ status } = {}) {
  // Prefer public "live drives" endpoint (commonly used by candidate app).
  // If server doesn't expose this, callers should handle errors and allow manual drive id.
  return api.get("/campus_drive/get_live_drives.php", {
    query: status ? { status } : undefined,
  });
}

export async function getCampusDriveDetails(driveId) {
  // Drive details + companies list
  return api.get("/campus_drive/get_drive_details.php", {
    query: { drive_id: driveId },
  });
}

export async function getDriveCompaniesList(driveId) {
  // Campus-panel public companies list (full list with ids + room info in response)
  return api.get("/campus_drive/get_drive_companies_list.php", {
    query: { drive_id: driveId },
  });
}

export async function searchStudents({ q, driveId, limit = 20, signal }) {
  return api.get("/campus_drive/search_student_applications.php", {
    query: { q, drive_id: driveId, limit },
    signal,
  });
}

export async function createCampusStudentProfile({ name, email, phone }) {
  return api.post("/campus_drive/create_campus_student_profile.php", {
    body: { name, email, phone },
  });
}

export async function createCampusApplication({ sid, c_sid, drive_id, preferences }) {
  return api.post("/campus_drive/create_campus_application.php", {
    body: { sid, c_sid, drive_id, preferences },
  });
}

export async function updateApplicationPreferences({ application_id, preferences }) {
  return api.post("/campus_drive/update_application_preferences.php", {
    body: { application_id, preferences },
  });
}

export async function updateApplicationStatus({ application_id, status, company_id } = {}) {
  // Production deployment may not include `/admin` folder; keep endpoint without it.
  return api.post("/campus_drive/update_application_status.php", {
    body: { application_id, status, company_id },
  });
}

export async function markQrPrinted({ application_id, drive_id, sid, c_sid } = {}) {
  return api.post("/campus_drive/mark_qr_printed.php", {
    body: { application_id, drive_id, sid, c_sid },
  });
}

export async function getQrApplicationDetails({ application_id, t } = {}) {
  return api.get("/campus_drive/get_qr_application_details.php", {
    query: { application_id, t },
  });
}
