import { api, setAuthToken } from "./client";

export async function adminLogin({ email, password }) {
  const res = await api.post("/auth/login.php", { body: { email, password } });
  if (res?.status && res?.token) {
    setAuthToken(res.token);
  }
  return res;
}

export async function getCampusDrives({ status } = {}) {
  // Production deployment may not include `/admin` folder; keep endpoint without it.
  return api.get("/campus_drive/get_campus_drives.php", {
    query: status ? { status } : undefined,
  });
}

export async function getCampusDriveDetails(driveId) {
  // Production deployment may not include `/admin` folder; keep endpoint without it.
  return api.get("/campus_drive/get_campus_drive_details.php", {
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
