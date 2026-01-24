import { useEffect, useMemo, useState } from "react";
import { getQrApplicationDetails } from "../api/campusDrive";

function safeString(v) {
  return v == null ? "" : String(v);
}

export default function PrintQrModal({ student, onClose, onPrinted }) {
  // ✅ ONLY preference id
  const prefId = student?.application?.application_preference?.id ?? null;

  const [details, setDetails] = useState(null);

  /* =========================
     FETCH DATA
  ========================= */
useEffect(() => {
  console.log("PrintQrModal: useEffect triggered");
  console.log("PrintQrModal: student prop:", student);
  console.log("PrintQrModal: prefId computed:", prefId);

  if (!prefId) {
    console.log("No preference ID available for student:", student);
    return;
  }

  console.log("Fetching QR details for preference ID:", prefId);

  (async () => {
    try {
      console.log("PrintQrModal: Calling getQrApplicationDetails with id:", prefId);
      const res = await getQrApplicationDetails({ id: prefId });
      console.log("QR API response:", res);
      if (res?.status) {
        setDetails(res.data);
      } else {
        console.error("Failed to fetch QR details:", res?.message);
      }
    } catch (error) {
      console.error("Error fetching QR details:", error);
    }
  })();
}, [prefId, student]);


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
    return `${origin.replace(/\/$/, "")}${basePath}qr?id=${payload.id}`;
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
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code for ${safeString(payload.student?.name)}</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </head>
        <body style="font-family:Arial;padding:24px;margin:0;background:#fff">
          <h2 style="margin:0 0 12px 0">${safeString(payload.student?.name)}</h2>
          <p style="margin:0 0 16px 0">Campus Verification Panel</p>
          <img src="${qrUrl}" width="240" height="240" style="display:block;border:1px solid #ddd" />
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
