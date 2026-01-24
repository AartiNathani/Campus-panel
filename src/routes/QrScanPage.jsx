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
      setLoading(true);
      setError("");
      try {
        const res = await getQrApplicationDetails({
          application_id: idFromPath || undefined,
          t: idFromPath ? undefined : t,
        });
        if (!alive) return;
        if (res?.status) {
          setData(res.data || null);
        } else {
          setError(res?.message || "Unable to load details");
        }
      } catch (e) {
        if (!alive) return;
        setError(e?.data?.message || e?.message || "Unable to load details");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [t, idFromPath]);

  if (loading) {
    return (
      <div style={{ padding: 28 }}>
        <div style={{ fontWeight: 800, color: "#00395B", fontSize: 20 }}>Loading…</div>
        <div style={{ color: "#666", marginTop: 8 }}>Please wait</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 28 }}>
        <div style={{ fontWeight: 800, color: "#b00020", fontSize: 20 }}>Unable to open</div>
        <div style={{ color: "#666", marginTop: 8 }}>{error}</div>
      </div>
    );
  }

  const studentName = data?.student?.name || "Student";
  const prefs = Array.isArray(data?.preferences) ? data.preferences : [];
  const placedCompanyName = data?.placed_company?.company_name || "";
  const isPlaced = Number(data?.isPlaced || 0) === 1 || !!placedCompanyName;

  if (isPlaced) {
    return (
      <div style={{ padding: 28, maxWidth: 720, margin: "0 auto" }}>
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            background: "rgba(91, 152, 33, 0.10)",
            border: "1px solid rgba(91, 152, 33, 0.25)",
          }}
        >
          <div style={{ fontWeight: 900, color: "#5B9821", fontSize: 22 }}>
            Congratulations!
          </div>
          <div style={{ color: "#00395B", fontSize: 16, marginTop: 8 }}>
            {studentName} you are selected
            {placedCompanyName ? ` in ${placedCompanyName}` : ""}.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 28, maxWidth: 860, margin: "0 auto" }}>
      <div style={{ fontWeight: 900, color: "#00395B", fontSize: 22 }}>{studentName}</div>
      <div style={{ color: "#666", marginTop: 6, fontSize: 13 }}>
        Preferences
      </div>

      <div
        style={{
          marginTop: 14,
          background: "white",
          borderRadius: 14,
          border: "1px solid rgba(0,0,0,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "60px 1fr 220px 140px",
            gap: 0,
            padding: "12px 14px",
            background: "linear-gradient(180deg, #00395B 0%, #002d47 100%)",
            color: "white",
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: 0.3,
            textTransform: "uppercase",
          }}
        >
          <div>#</div>
          <div>Company</div>
          <div>Room</div>
          <div>Status</div>
        </div>

        {prefs.length === 0 ? (
          <div style={{ padding: 16, color: "#666" }}>No preferences found</div>
        ) : (
          prefs.map((p) => (
            <div
              key={`${p.preference_number ?? ""}-${p.campus_drive_company_id ?? ""}`}
              style={{
                display: "grid",
                gridTemplateColumns: "60px 1fr 220px 140px",
                padding: "12px 14px",
                borderTop: "1px solid #eee",
                alignItems: "center",
                fontSize: 14,
              }}
            >
              <div style={{ color: "#00395B", fontWeight: 800 }}>
                {p.preference_number || "-"}
              </div>
              <div>{p.company_name || "-"}</div>
              <div style={{ color: "#666" }}>{p.room_address || "-"}</div>
              <div style={{ fontWeight: 800, color: "#00395B" }}>
                {p.status || "-"}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

