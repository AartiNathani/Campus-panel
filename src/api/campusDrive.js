import { api, setAuthToken } from "./client";

// Server path uses hyphen: /api/campus-drive/...
// Keep a fallback to underscore for any legacy deployments.
const CAMPUS_DRIVE_BASE_PRIMARY = "/campus-drive";
const CAMPUS_DRIVE_BASE_FALLBACK = "/campus_drive";

async function cdGet(path, opts) {
  try {
    return await api.get(`${CAMPUS_DRIVE_BASE_PRIMARY}${path}`, opts);
  } catch (e) {
    if (e?.status === 404) {
      return await api.get(`${CAMPUS_DRIVE_BASE_FALLBACK}${path}`, opts);
    }
    throw e;
  }
}

async function cdPost(path, opts) {
  try {
    return await api.post(`${CAMPUS_DRIVE_BASE_PRIMARY}${path}`, opts);
  } catch (e) {
    if (e?.status === 404) {
      return await api.post(`${CAMPUS_DRIVE_BASE_FALLBACK}${path}`, opts);
    }
    throw e;
  }
}

export async function adminLogin({ email, password }) {
  // Legacy alias: CVP now uses panel auth (help desk) login.
  // Accepts "email" input but sends it as desk_id.
  return helpDeskLogin({ desk_id: email, password });
}

export async function helpDeskLogin({ desk_id, password }) {
  const paths = [
    // Most common (as in repo)
    "/panel_auth/help_desk_signin.php",
    // Some deployments may place help_desk auth under a folder
    "/panel_auth/help_desk/help_desk_signin.php",
    "/panel_auth/help_desk/signin.php",
  ];

  let res;
  for (const path of paths) {
    try {
      const r = await api.post(path, { body: { desk_id, password } });
      // If backend returned HTML (non-JSON), try the next candidate path.
      if (r?.message === "Non-JSON response") continue;
      res = r;
      break;
    } catch (e) {
      // If endpoint isn't deployed at this path, try next.
      if (e?.status === 404) continue;
      throw e;
    }
  }

  if (!res) {
    const err = new Error("Login API not found on server (panel_auth/help_desk).");
    err.status = 404;
    throw err;
  }

  if (res?.status && res?.token) setAuthToken(res.token);
  return res;
}

export async function helpDeskLogout() {
  const paths = [
    "/panel_auth/help_desk_logout.php",
    "/panel_auth/help_desk/help_desk_logout.php",
    "/panel_auth/help_desk/logout.php",
  ];

  for (const path of paths) {
    try {
      const r = await api.post(path);
      if (r?.message === "Non-JSON response") continue;
      return r;
    } catch (e) {
      if (e?.status === 404) continue;
      throw e;
    }
  }

  const err = new Error("Logout API not found on server (panel_auth/help_desk).");
  err.status = 404;
  throw err;
}

export async function verifyPanelToken() {
  const paths = ["/panel_auth/verify_token.php", "/panel_auth/help_desk/verify_token.php"];
  for (const path of paths) {
    try {
      const r = await api.get(path);
      if (r?.message === "Non-JSON response") continue;
      return r;
    } catch (e) {
      if (e?.status === 404) continue;
      throw e;
    }
  }

  const err = new Error("Token verify API not found on server (panel_auth).");
  err.status = 404;
  throw err;
}

export async function getCampusDrives({ status } = {}) {
  // Prefer public "live drives" endpoint (commonly used by candidate app).
  // If server doesn't expose this, callers should handle errors and allow manual drive id.
  return cdGet("/get_live_drives.php", {
    query: status ? { status } : undefined,
  });
}

export async function getCampusDriveDetails(driveId) {
  // Drive details + companies list
  return cdGet("/get_drive_details.php", {
    query: { drive_id: driveId },
  });
}

export async function getDriveCompaniesList(driveId) {
  // Campus-panel public companies list (full list with ids + room info in response)
  return cdGet("/get_drive_companies_list.php", {
    query: { drive_id: driveId },
  });
}

export async function searchStudents({ q, driveId, limit = 20, signal }) {
  console.log("API: searchStudents called with:", { q, driveId, limit });
  try {
    const result = await cdGet("/search_student_applications.php", {
      query: { q, drive_id: driveId, limit },
      signal,
    });
    console.log("API: searchStudents result:", result);
    return result;
  } catch (error) {
    console.error("API: searchStudents error:", error);
    throw error;
  }
}

export async function createCampusStudentProfile({ name, email, phone }) {
  return cdPost("/create_campus_student_profile.php", {
    body: { name, email, phone },
  });
}

export async function createCampusApplication({ sid, c_sid, drive_id, preferences }) {
  return cdPost("/create_campus_application.php", {
    body: { sid, c_sid, drive_id, preferences },
  });
}

export async function updateApplicationPreferences({ application_id, preferences }) {
  return cdPost("/update_application_preferences.php", {
    body: { application_id, preferences },
  });
}

export async function updateApplicationStatus({ application_id, status, company_id } = {}) {
  // Production deployment may not include `/admin` folder; keep endpoint without it.
  return cdPost("/update_application_status.php", {
    body: { application_id, status, company_id },
  });
}

export async function markQrPrinted({ application_id, drive_id, sid, c_sid } = {}) {
  return cdPost("/mark_qr_printed.php", {
    body: { application_id, drive_id, sid, c_sid },
  });
}

export async function getQrApplicationDetails({ id, t } = {}) {
  console.log("API: getQrApplicationDetails called with:", { id, t });
  try {
    const result = await cdGet("/get_qr_application_details.php", {
      query: { id, t },
    });
    console.log("API: getQrApplicationDetails result:", result);
    return result;
  } catch (error) {
    console.error("API: getQrApplicationDetails error:", error);
    throw error;
  }
}
