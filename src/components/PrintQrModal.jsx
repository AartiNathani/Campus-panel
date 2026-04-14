import { useEffect, useMemo, useState } from "react";
import { getQrApplicationDetails } from "../api/campusDrive";

function safeString(v) {
  return v == null ? "" : String(v);
}

export default function PrintQrModal({ student, onClose, onPrinted }) {
  // Public API resolves campus_applications.id first (same as edit row); legacy QRs used preference id.
  const applicationId = student?.application?.application_id ?? null;
  const preferenceId = student?.application?.application_preference?.id ?? null;
  const qrLookupId = applicationId ?? preferenceId;
  const [details, setDetails] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [qrReady, setQrReady] = useState(false);
  const [qrLoadError, setQrLoadError] = useState(false);
  const modalFullName = safeString(
    student?.user_name ||
      student?.name ||
      details?.student?.name ||
      details?.student?.user_name
  );

  /* =========================
     FETCH DATA
  ========================= */
  useEffect(() => {
    if (!qrLookupId) {
      setIsFetching(false);
      return;
    }

    (async () => {
      setIsFetching(true);
      try {
        const res = await getQrApplicationDetails({ id: qrLookupId });
        if (res?.status) {
          setDetails(res.data);
        } else {
          console.error("Failed to fetch QR details:", res?.message);
        }
      } catch (error) {
        console.error("Error fetching QR details:", error);
      } finally {
        setIsFetching(false);
      }
    })();
  }, [qrLookupId]);

  /* =========================
     PAYLOAD
  ========================= */
  const payload = useMemo(() => {
    return {
      id: qrLookupId,
      application_id: applicationId ?? details?.application_id ?? null,
      drive_id: details?.drive_id ?? null,
      student: details?.student ?? {},
      status: details?.status ?? null,
      isPlaced: details?.isPlaced ?? 0,
      preferences: details?.preferences ?? [],
    };
  }, [details, qrLookupId, applicationId]);

  /* =========================
     QR URL (?id=campus_applications.id when possible)
  ========================= */
  const landingUrl = useMemo(() => {
    const origin =
      import.meta.env.VITE_QR_PUBLIC_BASE_URL || window.location.origin;
    const basePath = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
    return `${origin.replace(/\/$/, "")}${basePath}?id=${payload.id}`;
  }, [payload.id]);

  const qrUrl = useMemo(() => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
      landingUrl
    )}`;
  }, [landingUrl]);

  useEffect(() => {
    setQrReady(false);
    setQrLoadError(false);
  }, [qrUrl]);

  /* =========================
     PRINT FUNCTION
  ========================= */
  const handlePrint = () => {
    onPrinted?.(payload);
    const fullName = safeString(
      payload.student?.name ||
      payload.student?.user_name ||
      student?.user_name ||
      student?.name
    );

    const win = window.open("", "_blank", "width=700,height=700");
    if (!win) return;

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code for ${safeString(payload.student?.name)}</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <style>
            @page {
              margin: 0;
              size: auto;
            }

            html, body {
              margin: 0;
              padding: 0;
              width: 100%;
            }

            body {
              font-family: Arial, sans-serif;
              text-align: center;
              background: #fff;
            }

            img {
              display: block;
              margin: 0 auto;
              border: none;
              outline: none;
              box-shadow: none;
            }

            .full-name {
              margin-top: 6px;
              width: 240px;
              margin-left: auto;
              margin-right: auto;
              font-size: 24px;
              font-weight: 700;
              line-height: 1.2;
              color: #000;
              text-align: center;
              white-space: nowrap;
              overflow: hidden;
            }
          </style>
        </head>
        <body>
          <img id="print-qr-img" src="${qrUrl}" width="240" height="240" />
          <div id="print-full-name" class="full-name">${fullName}</div>
          <script>
            const img = document.getElementById('print-qr-img');
            const fullNameEl = document.getElementById('print-full-name');
            let printed = false;

            function fitNameToWidth() {
              if (!fullNameEl) return;
              const max = 25;
              const min = 12;
              let size = max;
              fullNameEl.style.fontSize = size + 'px';
              while (size > min && fullNameEl.scrollWidth > fullNameEl.clientWidth) {
                size -= 1;
                fullNameEl.style.fontSize = size + 'px';
              }
            }

            function doPrint() {
              if (printed) return;
              printed = true;
              fitNameToWidth();
              setTimeout(() => {
                window.print();
                window.close();
              }, 80);
            }

            if (img && img.complete) {
              doPrint();
            } else if (img) {
              img.addEventListener('load', doPrint);
              img.addEventListener('error', doPrint);
              // Fallback: don't hang forever if image server is slow.
              setTimeout(doPrint, 2500);
            } else {
              doPrint();
            }
          </script>
        </body>
      </html>
    `);

    win.document.close();
  };

  return (
    <>
      <div className="modal-backdrop qr-modal-backdrop" onClick={onClose}>
        <div className="qr-modal-card" onClick={(e) => e.stopPropagation()}>
          <div className="qr-modal-body">
            {!qrLookupId && (
              <div className="qr-loader-wrap">
                <div className="qr-loader-text" style={{ color: "#b00020" }}>
                  No application on this drive — save the student application first, then print QR.
                </div>
              </div>
            )}
            {qrLookupId && qrLoadError ? (
              <div className="qr-loader-wrap">
                <div className="qr-loader-text">Error loading QR</div>
              </div>
            ) : qrLookupId ? (
              <>
                {!qrReady && (
                  <div className="qr-loader-wrap">
                    <div className="qr-loader" />
                    <div className="qr-loader-text">Generating QR...</div>
                  </div>
                )}
                <img
                  className="qr-image"
                  src={qrUrl}
                  width={240}
                  height={240}
                  onLoad={() => {
                    setQrReady(true);
                    setQrLoadError(false);
                  }}
                  onError={() => {
                    setQrLoadError(true);
                  }}
                  style={{ display: qrReady ? "block" : "none" }}
                  alt="Student QR"
                />
                {qrReady && modalFullName && (
                  <div className="qr-preview-name">{modalFullName}</div>
                )}
              </>
            ) : null}
          </div>

          <div className="qr-modal-footer">
            <button className="qr-btn qr-btn-close" onClick={onClose}>Close</button>
            <button
              className="qr-btn qr-btn-print"
              onClick={handlePrint}
              disabled={!qrReady || !qrLookupId}
            >
              Print
            </button>
          </div>
        </div>
      </div>
    </>
  );
}