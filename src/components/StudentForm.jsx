import { useState, useEffect, useMemo } from "react";

export default function StudentForm({
  onClose,
  onSave,
  initialData = null,
  isEditMode = false,
  companies = [],
}) {
  const isPlacedLocked = Number(initialData?.application?.isPlaced || 0) === 1;
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    preferences: []
  });
  const [errors, setErrors] = useState({});
  const [companySearch, setCompanySearch] = useState("");

  // If companies list fails to load (e.g. CORS), still show already-selected companies
  // coming from `initialData.application.preferences` (each has campus_drive_company_id + company_name).
  const fallbackCompaniesFromInitial = useMemo(() => {
    const prefs = initialData?.application?.preferences;
    if (!Array.isArray(prefs)) return [];
    return prefs
      .map((p) => {
        const id = Number(p?.campus_drive_company_id);
        if (!Number.isFinite(id) || id <= 0) return null;
        return {
          __id: id,
          __name: p?.company_name || `Company #${id}`,
          raw: p,
        };
      })
      .filter(Boolean);
  }, [initialData]);

  useEffect(() => {
    if (initialData) {
      const next = {
        name: initialData.name || initialData.user_name || "",
        phone: initialData.phone || initialData.phone_number || "",
        email: initialData.email || "",
        preferences:
          initialData.preferences ||
          initialData.application?.preferences
            ?.map((p) => p.campus_drive_company_id)
            .filter(Boolean) ||
          []
      };
      setFormData(next);
    }
  }, [initialData]);

  const validatePhone = (phone) => {
    const phoneRegex = /^\d{10}$/;
    return phoneRegex.test(phone);
  };  

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Only allow numbers for phone field
    if (name === "phone") {
      const numericValue = value.replace(/\D/g, "");
      setFormData(prev => ({
        ...prev,
        [name]: numericValue
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleCompanyToggle = (companyId) => {
    if (isPlacedLocked) return;
    setFormData(prev => {
      const currentPrefs = prev.preferences || [];
      const isSelected = currentPrefs.includes(companyId);
      
      let newPrefs;
      if (isSelected) {
        // Remove company if already selected
        newPrefs = currentPrefs.filter(c => c !== companyId);
      } else {
        // Add company if not selected (max 6)
        if (currentPrefs.length >= 6) {
          return prev; // Don't allow more than 6
        }
        newPrefs = [...currentPrefs, companyId];
      }
      
      return {
        ...prev,
        preferences: newPrefs
      };
    });
    
    // Clear error when user selects/deselects
    if (errors.preferences) {
      setErrors(prev => ({
        ...prev,
        preferences: ""
      }));
    }
  };

  const getCompanyId = (company) => {
    // Backend may return different shapes; normalize to campus_drive_companies.id
    const raw =
      company?.campus_drive_company_id ??
      company?.preference_id ??
      company?.id ??
      company?.company_id ??
      company?.cdc_id;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  };

  const getCompanyName = (company, fallbackId) => {
    const base =
      company?.company_name ||
      company?.name ||
      company?.title ||
      (fallbackId ? `Company #${fallbackId}` : "Company");
    const room =
      company?.room_address ||
      company?.room ||
      company?.raw?.room_address ||
      company?.raw?.room ||
      null;
    return room ? `${base} (${room})` : base;
  };

  const getCompanyCapp = (companyLike) => {
    // companyLike may be:
    // - normalizedCompanies item: {__id,__name,raw:<api-row>}
    // - api-row itself (fallbackCompaniesFromInitial uses raw = preference row)
    const raw =
      companyLike?.capp ??
      companyLike?.raw?.capp ??
      companyLike?.raw?.raw?.capp ??
      null;
    if (raw === null || raw === undefined) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
  };

  const normalizedCompanies = (Array.isArray(companies) ? companies : [])
    .map((c) => {
      const id = getCompanyId(c);
      return {
        __id: id,
        __name: getCompanyName(c, id),
        raw: c,
      };
    })
    .filter((c) => c.__id > 0);

  // Merge: API drive companies + fallback selected companies (so edit screen can show names even if list is empty)
  const availableCompanies = useMemo(() => {
    const map = new Map();
    for (const c of normalizedCompanies) {
      map.set(c.__id, c);
    }
    for (const c of fallbackCompaniesFromInitial) {
      if (!map.has(c.__id)) map.set(c.__id, c);
    }
    return Array.from(map.values());
  }, [normalizedCompanies, fallbackCompaniesFromInitial]);

  const filteredCompanies = availableCompanies.filter((c) =>
    (c.__name || "").toLowerCase().includes(companySearch.toLowerCase())
  );

  const selectedCompanyChips = useMemo(() => {
    const selectedIds = formData.preferences || [];
    const nameById = new Map(availableCompanies.map((c) => [c.__id, c.__name]));
    return selectedIds
      .map((id) => ({
        id,
        name: nameById.get(id) || `Company #${id}`,
      }))
      .filter((x) => Number.isFinite(Number(x.id)));
  }, [formData.preferences, availableCompanies]);

  // Check if form is completely filled and valid
  const isFormValid = () => {
    return (
      formData.name.trim() !== "" &&
      validatePhone(formData.phone) &&
      validateEmail(formData.email) &&
      formData.preferences.length >= 1 &&
      formData.preferences.length <= 6
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("StudentForm: handleSubmit called with formData:", formData);
    console.log("StudentForm: isEditMode:", isEditMode);
    console.log("StudentForm: initialData:", initialData);
    
    if (isPlacedLocked) {
      setErrors((prev) => ({
        ...prev,
        preferences: "Student is already placed. Preferences cannot be changed.",
      }));
      return;
    }
    const newErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Company validation - min 1, max 6 companies required
    if (
      !formData.preferences ||
      formData.preferences.length < 1 ||
      formData.preferences.length > 6
    ) {
      newErrors.preferences = "Please select 1 to 6 companies";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save the student data
    console.log("StudentForm: Calling onSave with:", formData);
    onSave(formData);
    
    // Reset form
    setFormData({
      name: "",
      phone: "",
      email: "",
      preferences: []
    });
    setErrors({});
  };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose}></div>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{isEditMode ? "Edit Student" : "Student Form"}</h3>
        <form onSubmit={handleSubmit}>
          <div>
            <input
              type="text"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleChange}
              className={errors.name ? "error" : ""}
            />
            {errors.name && <span className="error-message">{errors.name}</span>}
          </div>

          <div>
            <input
              type="text"
              name="phone"
              placeholder="Phone (10 digits)"
              value={formData.phone}
              onChange={handleChange}
              maxLength="10"
              className={errors.phone ? "error" : ""}
            />
            {errors.phone && <span className="error-message">{errors.phone}</span>}
          </div>

          <div>
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? "error" : ""}
            />
            {errors.email && <span className="error-message">{errors.email}</span>}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#333' }}>
              Company Preferences{" "}
              <span style={{ color: '#666', fontWeight: '400' }}>(Select up to 6 companies)</span>
            </label>
            {isPlacedLocked && (
              <div
                style={{
                  marginBottom: 10,
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "rgba(239, 68, 68, 0.10)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  color: "#b91c1c",
                  fontWeight: 700,
                }}
              >
                This student is already placed. Editing is disabled.
              </div>
            )}
            {selectedCompanyChips.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                {selectedCompanyChips.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCompanyToggle(c.id)}
                    disabled={isPlacedLocked}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      borderRadius: 999,
                      border: "1px solid rgba(0,57,91,0.20)",
                      background: "rgba(0,57,91,0.06)",
                      padding: "6px 10px",
                      cursor: isPlacedLocked ? "not-allowed" : "pointer",
                      opacity: isPlacedLocked ? 0.7 : 1,
                    }}
                    title="Click to remove"
                  >
                    <span style={{ fontSize: 13, color: "#00395B", fontWeight: 600 }}>{c.name}</span>
                    <span style={{ fontSize: 12, color: "#00395B" }}>✕</span>
                  </button>
                ))}
              </div>
            )}
            <input
              type="text"
              placeholder="Search companies..."
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
              disabled={isPlacedLocked}
              style={{
                width: '100%',
                padding: '10px 14px',
                marginBottom: '12px',
                border: '2px solid #e0e0e0',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            />
            <div className="company-checkboxes">
              {filteredCompanies.length === 0 ? (
                <div style={{ padding: '12px', color: '#999', textAlign: 'center' }}>
                  No companies found
                </div>
              ) : (
                filteredCompanies.map((c) => {
                  const isSelected = formData.preferences.includes(c.__id);
                  const disable = !isSelected && formData.preferences.length >= 6;
                  const capp = getCompanyCapp(c);
                  return (
                    <label
                      key={c.__id}
                      className="company-checkbox-label"
                      style={{ justifyContent: "space-between" }}
                    >
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 14 }}>{c.__name}</span>
                        {(capp ?? "0") && (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              color: "#1f2937",
                              background: "rgba(31,41,55,0.08)",
                              border: "1px solid rgba(31,41,55,0.18)",
                              padding: "2px 8px",
                              borderRadius: 999,
                            }}
                          >
                            CAPP: {capp ?? "0"}
                          </span>
                        )}
                        {isSelected && (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              color: "#5B9821",
                              background: "rgba(91, 152, 33, 0.10)",
                              border: "1px solid rgba(91, 152, 33, 0.25)",
                              padding: "2px 8px",
                              borderRadius: 999,
                            }}
                          >
                            Selected
                          </span>
                        )}
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleCompanyToggle(c.__id)}
                        disabled={disable || isPlacedLocked}
                      />
                    </label>
                  );
                })
              )}
            </div>
            <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
              Selected: {formData.preferences.length} / 6
            </div>
            {errors.preferences && <span className="error-message">{errors.preferences}</span>}
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button type="submit" disabled={isPlacedLocked} style={{ opacity: isPlacedLocked ? 0.7 : 1, cursor: isPlacedLocked ? "not-allowed" : "pointer" }}>
              {isEditMode ? "Update" : "Save"}
            </button>
            <button 
              type="button" 
              disabled={!isFormValid()}
              className={isFormValid() ? "print-qr-btn" : ""}
            >
              Print QR
            </button>
            <button type="button" onClick={onClose}>Close</button>
          </div>
        </form>
      </div>
    </>
  );
}