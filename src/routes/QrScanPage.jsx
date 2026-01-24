import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getQrApplicationDetails } from "../api/campusDrive";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function QrScanPage() {
  const q = useQuery();
  const applicationId = q.get("id")?.trim(); // /qr?id=149 (campus_application_preference id)

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    console.log("QR Scan Page opened");
    console.log("Application ID from QR:", applicationId);

    if (!applicationId || applicationId === 'null' || applicationId === 'undefined') {
      setError("Invalid or missing QR code");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        setError("");

        const res = await getQrApplicationDetails({
          id: applicationId,
        });

        if (!alive) return;

        if (res?.status && res.data) {
          setData(res.data);
        } else {
          setError(res?.message || "No data found for this QR");
        }
      } catch (e) {
        if (!alive) return;
        setError("Server error. Please try again later.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [applicationId]);

  /* -------------------- STATES -------------------- */

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: "center" }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Loading…</div>
        <div style={{ color: "#666", marginTop: 6 }}>
          Fetching student details
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: "#b00020" }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Unable to open</div>
        <div style={{ marginTop: 8 }}>{error}</div>
      </div>
    );
  }

  /* -------------------- DATA -------------------- */

  const studentName = data?.student?.name || "Student";
  const preferences = Array.isArray(data?.preferences)
    ? data.preferences.slice(0, 6)
    : [];

  /* -------------------- UI -------------------- */

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      {/* Student Name */}
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          marginBottom: 16,
          color: "#00395B",
        }}
      >
        {studentName}
      </div>

      {/* Preferences Table */}
      <div
        style={{
          border: "1px solid #ddd",
          borderRadius: 12,
          overflow: "hidden",
          background: "#fff",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "60px 1fr 260px 120px",
            background: "#00395B",
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
            padding: "12px 14px",
          }}
        >
          <div>#</div>
          <div>Company</div>
          <div>Room Address</div>
          <div>Status</div>
        </div>

        {/* Rows */}
        {preferences.length === 0 ? (
          <div style={{ padding: 16, color: "#666" }}>
            No preferences available
          </div>
        ) : (
          preferences.map((p, index) => (
            <div
              key={`${p.preference_number}-${index}`}
              style={{
                display: "grid",
                gridTemplateColumns: "60px 1fr 260px 120px",
                padding: "12px 14px",
                borderTop: "1px solid #eee",
                fontSize: 14,
                alignItems: "center",
              }}
            >
              <div style={{ fontWeight: 700 }}>
                {p.preference_number || index + 1}
              </div>

              <div>{p.company_name || "-"}</div>

              <div style={{ color: "#555" }}>
                {p.room_address || "-"}
              </div>

              <div
                style={{
                  fontWeight: 700,
                  color:
                    p.status === "selected"
                      ? "#2e7d32"
                      : "#b26a00",
                }}
              >
                {p.status || "pending"}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
