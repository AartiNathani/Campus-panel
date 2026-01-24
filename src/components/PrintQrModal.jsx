import { useEffect, useMemo, useState } from "react";
import { getQrApplicationDetails } from "../api/campusDrive";

function safeString(v) {
  return v == null ? "" : String(v);
}

export default function PrintQrModal({ student, onClose, onPrinted }) {
  const applicationId = student?.application?.application_id ?? null;
  const [details, setDetails] = useState(null);

  // Fetch authoritative data from campus_application_preference via backend API
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!applicationId) return;
      try {
        const res = await getQrApplicationDetails({ application_id: applicationId });
        if (!alive) return;
        if (res?.status) setDetails(res.data || null);
      } catch {
        // ignore; fallback to existing student data below
      }
    })();
    return () => {
      alive = false;
    };
  }, [applicationId]);

  const payload = useMemo(() => {
    const prefsFromDetails = Array.isArray(details?.preferences) ? details.preferences : null;
    const prefs =
      prefsFromDetails?.map((p) => ({
        preference_number: p.preference_number ?? null,
        campus_drive_company_id: p.campus_drive_company_id ?? null,
        company_id: p.company_id ?? null,
        company_name: p.company_name ?? null,
        room_id: p.room_id ?? p.roomid ?? null,
        room_address: p.room_address ?? null,
      })) ||
      (student?.application?.preferences || [])
        .map((p) => ({
          preference_number: p.preference_number ?? null,
          campus_drive_company_id: p.campus_drive_company_id ?? null,
          company_id: p.company_id ?? null,
          company_name: p.company_name ?? null,
          room_id: p.room_id ?? p.roomid ?? null,
          room_address: p.room_address ?? null,
        }))
        .slice(0, 6);

    return {
      application_id: details?.application_id ?? applicationId,
      drive_id: details?.drive_id ?? student?.application?.drive_id ?? null,
      student: details?.student || {
        name: student?.user_name ?? null,
        email: student?.email ?? null,
        phone: student?.phone_number ?? null,
        sid: student?.sid ?? null,
        c_sid: student?.c_sid ?? null,
      },
      status: details?.status ?? student?.application?.status ?? null,
      isPlaced: details?.isPlaced ?? 0,
      preferences: prefs,
      generated_at: new Date().toISOString(),
    };
  }, [details, student, applicationId]);

  // QR should contain ONLY a URL with id. All details will be fetched after scan.
  const landingUrl = useMemo(() => {
    const origin = import.meta.env.VITE_QR_PUBLIC_BASE_URL || window.location.origin;
    // Ensure QR URL includes the deployed sub-path (Vite base).
    const basePath = import.meta.env.BASE_URL || "/";
    return `${origin.replace(/\/$/, "")}${basePath}qr?id=${payload.application_id}`;
  }, [payload.application_id]);

  const qrUrl = useMemo(() => {
    // Uses a QR image service (no npm dependency). Works in dev immediately.
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(landingUrl)}`;
  }, [landingUrl]);

  const handlePrint = () => {
    // As soon as QR is generated for printing, mark `present=1` via parent handler (backend).
    // This keeps backend as source of truth.
    onPrinted?.(payload);

    const win = window.open("", "_blank", "noopener,noreferrer,width=800,height=900");
    if (!win) return;

    // IMPORTANT: Do not print preferences in the print view. They will be shown after scan only.

    win.document.write(`
      <html>
        <head>
          <title>Print QR</title>
          <meta charset="utf-8" />
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            .row { display: flex; gap: 24px; align-items: flex-start; }
            .box { border: 1px solid #ddd; border-radius: 12px; padding: 16px; }
            h2 { margin: 0 0 8px; color: #00395B; }
            .muted { color: #666; font-size: 13px; }
            .kv { margin: 6px 0; font-size: 14px; }
            .label { font-weight: 700; color: #00395B; }
          </style>
        </head>
        <body>
          <div class="row">
            <div class="box">
              <h2>${safeString(payload.student?.name) || "Student"}</h2>
              <div class="muted">Campus Verification Panel</div>
              <div style="height: 12px"></div>
              <div style="height: 12px"></div>
              <div class="muted"><span class="label">QR Link:</span> ${safeString(landingUrl)}</div>
            </div>
            <div class="box">
              <img src="${qrUrl}" width="240" height="240" />
            </div>
          </div>
          <script>
            setTimeout(() => { window.print(); window.close(); }, 150);
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose}></div>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Print QR</h3>

        <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ fontWeight: 800, color: "#00395B", marginBottom: 6, fontSize: 18 }}>
              {payload.student?.name || student?.user_name || "Student"}
            </div>
            <div style={{ fontSize: 13, color: "#666" }}>
              (Preferences and room details will show after QR scan)
            </div>
          </div>

          <div style={{ width: 260 }}>
            <img
              src={qrUrl}
              alt="QR"
              width={240}
              height={240}
              style={{ display: "block", border: "1px solid #eee", borderRadius: 12 }}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", marginTop: "14px" }}>
          <button type="button" onClick={handlePrint}>
            Print
          </button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </>
  );
}

