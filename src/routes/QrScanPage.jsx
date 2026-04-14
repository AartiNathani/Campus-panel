import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getQrApplicationDetails } from "../api/campusDrive";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

function safeText(v) {
  if (v == null || v === "") return "—";
  return String(v);
}

function humanizeKey(k) {
  return String(k)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatStudentProfileField(raw) {
  if (raw == null) return null;
  if (typeof raw === "object") {
    return formatJsonToReadable(raw);
  }
  const s = String(raw).trim();
  if (!s || s === "[]" || s === "{}") return null;
  if (s.startsWith("[") || s.startsWith("{")) {
    try {
      return formatJsonToReadable(JSON.parse(s));
    } catch {
      return s;
    }
  }
  return s;
}

function formatJsonToReadable(j) {
  if (j == null) return null;
  if (Array.isArray(j)) {
    if (j.length === 0) return null;
    if (j.every((x) => typeof x === "string" || typeof x === "number")) {
      return j.map(String).join(", ");
    }
    return j
      .map((item) => {
        if (item == null) return null;
        if (typeof item === "object") return formatObjectLine(item);
        return String(item);
      })
      .filter(Boolean)
      .join("\n\n");
  }
  if (typeof j === "object") return formatObjectLine(j);
  return String(j);
}

function formatObjectLine(obj) {
  const preferred = [
    "qualification",
    "institute",
    "institute_name",
    "board",
    "year",
    "percentage",
    "company_name",
    "role",
    "designation",
    "duration",
    "years",
    "description",
    "job_title",
  ];
  const parts = [];
  const used = new Set();
  for (const key of preferred) {
    if (obj[key] != null && obj[key] !== "" && typeof obj[key] !== "object") {
      parts.push(`${humanizeKey(key)}: ${obj[key]}`);
      used.add(key);
    }
  }
  for (const [k, v] of Object.entries(obj)) {
    if (used.has(k) || v == null || v === "" || typeof v === "object") continue;
    parts.push(`${humanizeKey(k)}: ${v}`);
  }
  return parts.join(" · ");
}

function companyStatusLabel(status) {
  const s = (status || "pending").toLowerCase();
  if (s === "pending") return "Applied";
  if (s === "selected") return "Selected";
  if (s === "shortlisted") return "Shortlisted";
  if (s === "rejected") return "Rejected";
  return status ? String(status) : "—";
}

/* ---- Inline SVG icons (no extra deps) ---- */
function Ico({ children, className = "" }) {
  return (
    <span className={`qr-scan-svg ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        {children}
      </svg>
    </span>
  );
}

function IcoDoc() {
  return (
    <Ico>
      <path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M8 13h8M8 17h6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  );
}

function IcoUser() {
  return (
    <Ico>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </Ico>
  );
}

function IcoPhone() {
  return (
    <Ico>
      <path
        d="M5 4.5c0-.8.7-1.5 1.5-1.5h1.2c.6 0 1.1.4 1.3 1l1 2.5a1.5 1.5 0 0 1-.3 1.5l-1.2 1.2a12 12 0 0 0 5.5 5.5l1.2-1.2a1.5 1.5 0 0 1 1.5-.3l2.5 1c.5.2.9.7 1 1.3l.2 1.2c.1.8-.5 1.5-1.3 1.5h-.5C10.6 19 5 13.4 5 6.5v-2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Ico>
  );
}

function IcoMail() {
  return (
    <Ico>
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="m3 7 9 6 9-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  );
}

function IcoCap() {
  return (
    <Ico>
      <path d="M4.5 10.5 12 7l7.5 3.5L12 14 4.5 10.5z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M8 11.8V17c0 1 2.5 2 4 2s4-1 4-2v-5.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  );
}

function IcoBriefcase() {
  return (
    <Ico>
      <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3 12h18" stroke="currentColor" strokeWidth="1.75" />
    </Ico>
  );
}

function IcoSpark() {
  return (
    <Ico>
      <path
        d="M12 2l2.2 6.8H21l-5.5 4 2.1 6.7L12 15.9 6.4 19.5l2.1-6.7L3 8.8h6.8L12 2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Ico>
  );
}

function IcoMapPin() {
  return (
    <Ico>
      <path
        d="M12 21s7-4.35 7-10a7 7 0 1 0-14 0c0 5.65 7 10 7 10z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="2.5" stroke="currentColor" strokeWidth="1.75" />
    </Ico>
  );
}

function IcoCalendar() {
  return (
    <Ico>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  );
}

function IcoBuilding() {
  return (
    <Ico>
      <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Ico>
  );
}

function IcoPackage() {
  return (
    <Ico>
      <path d="M12 22V12M2 8l10-4 10 4-10 4L2 8z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M2 8v10l10 4v-10M12 12l10-4M22 8v10l-10 4" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    </Ico>
  );
}

function IcoAlert() {
  return (
    <Ico>
      <path d="M12 9v4m0 4h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M10.3 3.2 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.2a2 2 0 0 0-3.4 0z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </Ico>
  );
}

function IcoLoader() {
  return (
    <Ico className="qr-scan-svg--spin">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" strokeDasharray="42" strokeDashoffset="12" strokeLinecap="round" />
    </Ico>
  );
}

export default function QrScanPage() {
  const q = useQuery();
  const scanId = q.get("id")?.trim();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    if (!scanId || scanId === "null" || scanId === "undefined") {
      setError("Invalid or missing QR code");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getQrApplicationDetails({ id: scanId });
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
  }, [scanId]);

  if (loading) {
    return (
      <div className="qr-scan-page qr-scan-page--loading">
        <div className="qr-scan-loading">
          <div className="qr-scan-loading-icon-wrap">
            <IcoLoader />
          </div>
          <div className="qr-scan-loading-title">Loading…</div>
          <div className="qr-scan-loading-sub">Fetching your application</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="qr-scan-page qr-scan-page--loading">
        <div className="qr-scan-error">
          <div className="qr-scan-error-icon">
            <IcoAlert />
          </div>
          <div className="qr-scan-error-title">Unable to open</div>
          <div className="qr-scan-error-msg">{error}</div>
        </div>
      </div>
    );
  }

  const student = data?.student || {};
  const drive = data?.drive || null;
  const preferences = Array.isArray(data?.preferences)
    ? data.preferences.slice(0, 6)
    : [];
  const isPlaced = Number(data?.isPlaced || 0) === 1;
  const placedCompany = data?.placed_company;

  const driveTitle =
    drive?.title ||
    (data?.drive_id ? `Drive #${data.drive_id}` : "Campus drive");

  const qualification = formatStudentProfileField(student.qualification);
  const experience = formatStudentProfileField(student.experience);
  const skills = formatStudentProfileField(student.skills);
  const hasProfileExtra = qualification || experience || skills;

  const nameDisplay = safeText(student.name);

  return (
    <div className="qr-scan-page">
      <header className="qr-scan-hero">
        <div className="qr-scan-hero-badge" aria-hidden>
          <IcoDoc />
        </div>
        <div className="qr-scan-hero-text">
          <h1 className="qr-scan-h1">Application details</h1>
          <p className="qr-scan-hero-sub">Your campus registration summary</p>
        </div>
      </header>

      <section className="qr-scan-card qr-scan-card--student">
        <div className="qr-scan-section-head">
          <span className="qr-scan-section-ico qr-scan-section-ico--blue">
            <IcoUser />
          </span>
          <span className="qr-scan-section-label">Student</span>
        </div>

        <div className="qr-scan-profile-main">
          <div className="qr-scan-name">{nameDisplay}</div>
          <div className="qr-scan-field">
            <span className="qr-scan-field-ico qr-scan-field-ico--teal">
              <IcoPhone />
            </span>
            <div className="qr-scan-field-body">
              <span className="qr-scan-field-label">Phone</span>
              <span className="qr-scan-field-value">{safeText(student.phone)}</span>
            </div>
          </div>
          <div className="qr-scan-field">
            <span className="qr-scan-field-ico qr-scan-field-ico--violet">
              <IcoMail />
            </span>
            <div className="qr-scan-field-body">
              <span className="qr-scan-field-label">Email</span>
              <span className="qr-scan-field-value">{safeText(student.email)}</span>
            </div>
          </div>
        </div>

        {hasProfileExtra && (
          <div className="qr-scan-extra">
            {qualification && (
              <div className="qr-scan-block">
                <div className="qr-scan-block-head">
                  <span className="qr-scan-block-ico">
                    <IcoCap />
                  </span>
                  <span className="qr-scan-block-title">Qualification</span>
                </div>
                <div className="qr-scan-block-body">{qualification}</div>
              </div>
            )}
            {experience && (
              <div className="qr-scan-block">
                <div className="qr-scan-block-head">
                  <span className="qr-scan-block-ico">
                    <IcoBriefcase />
                  </span>
                  <span className="qr-scan-block-title">Experience</span>
                </div>
                <div className="qr-scan-block-body">{experience}</div>
              </div>
            )}
            {skills && (
              <div className="qr-scan-block">
                <div className="qr-scan-block-head">
                  <span className="qr-scan-block-ico">
                    <IcoSpark />
                  </span>
                  <span className="qr-scan-block-title">Skills</span>
                </div>
                <div className="qr-scan-block-body">{skills}</div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="qr-scan-card qr-scan-card--drive">
        <div className="qr-scan-section-head">
          <span className="qr-scan-section-ico qr-scan-section-ico--green">
            <IcoMapPin />
          </span>
          <span className="qr-scan-section-label">Campus drive</span>
        </div>
        <div className="qr-scan-drive-title">{driveTitle}</div>
        {(drive?.city || drive?.venue || (drive?.start_date && drive?.end_date)) && (
          <div className="qr-scan-drive-meta">
            {(drive?.venue || drive?.city) && (
              <div className="qr-scan-drive-line">
                <span className="qr-scan-drive-line-ico">
                  <IcoMapPin />
                </span>
                <span>{[drive?.venue, drive?.city].filter(Boolean).join(" · ")}</span>
              </div>
            )}
            {drive?.start_date && drive?.end_date && (
              <div className="qr-scan-drive-line">
                <span className="qr-scan-drive-line-ico">
                  <IcoCalendar />
                </span>
                <span className="qr-scan-drive-dates">
                  {drive.start_date} → {drive.end_date}
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {isPlaced && (
        <div className="qr-scan-alert" role="status">
          <div className="qr-scan-alert-row">
            <span className="qr-scan-alert-ico">
              <IcoAlert />
            </span>
            <div>
              <div className="qr-scan-alert-title">Already placed</div>
              <div className="qr-scan-alert-text">This student is already placed.</div>
              {placedCompany?.company_name && (
                <div className="qr-scan-alert-placed">Placed at: {placedCompany.company_name}</div>
              )}
              <div className="qr-scan-alert-note">Editing preferences is disabled in the panel.</div>
            </div>
          </div>
        </div>
      )}

      <div className="qr-scan-section-bar">
        <span className="qr-scan-section-ico qr-scan-section-ico--slate">
          <IcoBuilding />
        </span>
        <span className="qr-scan-section-title">Companies applied for</span>
      </div>

      {preferences.length === 0 ? (
        <div className="qr-scan-empty">No companies listed for this application.</div>
      ) : (
        <div className="qr-scan-pref-list">
          {preferences.map((p, index) => {
            const capp =
              p.capp != null && String(p.capp).trim() !== ""
                ? String(p.capp).trim()
                : null;
            const rawStatus = (p.status || "pending").toLowerCase();
            const isSel = rawStatus === "selected";
            const badgeText = companyStatusLabel(p.status);
            const num = p.preference_number || index + 1;
            return (
              <article className="qr-scan-pref-card" key={`${p.preference_number}-${index}`}>
                <div className={`qr-scan-pref-head${capp ? " has-capp" : ""}`}>
                  <div className="qr-scan-pref-title">
                    <span className="qr-scan-pref-num">{num}</span>
                    <span className="qr-scan-company-name">{p.company_name || "—"}</span>
                  </div>
                  <span
                    className={`qr-scan-pref-badge ${
                      isSel ? "qr-scan-pref-badge--selected" : "qr-scan-pref-badge--other"
                    }`}
                  >
                    {badgeText}
                  </span>
                </div>
                {capp && (
                  <div className="qr-scan-capp">
                    <span className="qr-scan-capp-ico">
                      <IcoPackage />
                    </span>
                    <span className="qr-scan-capp-text">
                      <span className="qr-scan-capp-k">CAPP</span>
                      {capp}
                    </span>
                  </div>
                )}
                {p.room_address && (
                  <div className="qr-scan-room">
                    <span className="qr-scan-room-label">Venue</span>
                    {p.room_address}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
