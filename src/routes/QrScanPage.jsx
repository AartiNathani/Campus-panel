import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { getQrApplicationDetails } from "../api/campusDrive";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function QrScanPage() {
  const q = useQuery();
  const t = q.get("t") || "";
  const params = useParams();
  const idFromPath = params.id ? Number(params.id) : 0;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        // ✅ SAFE PAYLOAD (MOST IMPORTANT FIX)
        const payload = {};
        if (idFromPath > 0) {
          payload.application_id = idFromPath;
        } else if (t) {
          payload.t = t;
        } else {
          setError("Invalid QR link");
          setLoading(false);
          return;
        }

        const res = await getQrApplicationDetails(payload);
        if (!alive) return;

        if (res?.status) {
          setData(res.data || null);
        } else {
          setError(res?.message || "Unable to load details");
        }
      } catch (e) {
        if (!alive) return;
        setError("Unable to load details");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [t, idFromPath]);

  if (loading) {
    return <div style={{ padding: 24 }}>Loading…</div>;
  }

  if (error) {
    return <div style={{ padding: 24, color: "red" }}>{error}</div>;
  }

  // ✅ ONLY REQUIRED DATA
  const studentName = data?.student?.name || "Student";
  const prefs = Array.isArray(data?.preferences) ? data.preferences : [];

  return (
    <div style={{ padding: 24, maxWidth: 700, margin: "0 auto" }}>
      {/* Student Name */}
      <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>
        {studentName}
      </div>

      {/* Preferences */}
      {prefs.length === 0 ? (
        <div>No preferences found</div>
      ) : (
        prefs.map((p, index) => (
          <div
            key={`${p.preference_number}-${index}`}
            style={{
              padding: 14,
              marginBottom: 12,
              borderRadius: 10,
              border: "1px solid #ddd",
            }}
          >
            <div style={{ fontWeight: 700 }}>
              Preference {p.preference_number || index + 1}
            </div>
            <div>Company: {p.company_name || "-"}</div>
            <div>Room: {p.room_address || "-"}</div>
            <div>Status: {p.status || "-"}</div>
          </div>
        ))
      )}
    </div>
  );
}
 