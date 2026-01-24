import { useEffect, useMemo, useState } from "react";
import { getQrApplicationDetails } from "../api/campusDrive";

function safeString(v) {
  return v == null ? "" : String(v);
}

export default function PrintQrModal({ student, onClose, onPrinted }) {
  // ✅ ONLY preference id
  const prefId = student?.application?.application_preference_id ?? null;

  const [details, setDetails] = useState(null);

  /* =========================
     FETCH DATA
  ========================= */
useEffect(() => {
  if (!prefId) return;

  (async () => {
    const res = await getQrApplicationDetails({ id: prefId });
    if (res?.status) setDetails(res.data);
  })();
}, [prefId]);


  /* =========================
     PAYLOAD
  ========================= */
  const payload = useMemo(() => {
    return {
      id: prefId,
      drive_id: details?.drive_id ?? null,
      student: details?.student ?? {},
      status: details?.status ?? null,
      isPlaced: details?.isPlaced ?? 0,
      preferences: details?.preferences ?? [],
    };
  }, [details, prefId]);

  /* =========================
     QR URL
  ========================= */
  const landingUrl = useMemo(() => {
    const origin = import.meta.env.VITE_QR_PUBLIC_BASE_URL || window.location.origin;
    const basePath = import.meta.env.BASE_URL || "/";
    return `${origin.replace(/\/$/, "")}${basePath}qr?id=${payload.data.id}`;
  }, [payload.id]);

  const qrUrl = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
      landingUrl
    )}`;
  }, [landingUrl]);

  /* =========================
     PRINT
  ========================= */
  const handlePrint = () => {
    onPrinted?.(payload);

    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) return;

    win.document.write(`
      <html>
        <body style="font-family:Arial;padding:24px">
          <h2>${safeString(payload.student?.name)}</h2>
          <p>Campus Verification Panel</p>
          <img src="${qrUrl}" width="240" />
          <script>
            setTimeout(()=>{window.print();window.close()},150);
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Print QR</h3>

        <img src={qrUrl} width={240} />

        <div style={{ marginTop: 12 }}>
          <button onClick={handlePrint}>Print</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </>
  );
}
