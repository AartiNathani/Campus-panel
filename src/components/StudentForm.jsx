import { useState, useEffect } from "react";

export default function StudentForm({
  onClose,
  onSave,
  initialData = null,
  isEditMode = false,
  companies = [],
}) {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    preferences: []
  });
  const [errors, setErrors] = useState({});
  const [companySearch, setCompanySearch] = useState("");
  const [manualPrefText, setManualPrefText] = useState("");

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
      setManualPrefText((next.preferences || []).join(", "));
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

  const parseManualPrefs = (text) => {
    // Accept comma / space separated ids
    const parts = String(text)
      .split(/[\s,]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const nums = parts
      .map((p) => Number(p))
      .filter((n) => Number.isFinite(n) && n > 0);
    // de-dupe while keeping order
    return Array.from(new Set(nums));
  };

  const handleManualPrefsChange = (text) => {
    setManualPrefText(text);
    const prefs = parseManualPrefs(text);
    setFormData((prev) => ({ ...prev, preferences: prefs }));
    if (errors.preferences) {
      setErrors((prev) => ({ ...prev, preferences: "" }));
    }
  };

  const filteredCompanies = companies.filter((company) =>
    (company.company_name || "")
      .toLowerCase()
      .includes(companySearch.toLowerCase())
  );

  // Check if form is completely filled and valid
  const isFormValid = () => {
    return (
      formData.name.trim() !== "" &&
      validatePhone(formData.phone) &&
      validateEmail(formData.email) &&
      formData.preferences.length === 6
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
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

    // Company validation - exactly 6 companies required
    if (!formData.preferences || formData.preferences.length !== 6) {
      newErrors.preferences = companies.length
        ? "Please select exactly 6 companies"
        : "Please enter exactly 6 company ids";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save the student data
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
              Company Preferences <span style={{ color: '#666', fontWeight: '400' }}>(Select 6 companies)</span>
            </label>
            {companies.length ? (
              <>
                <input
                  type="text"
                  placeholder="Search companies..."
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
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
                    filteredCompanies.map((company) => (
                      <label key={company.id} className="company-checkbox-label">
                        <input
                          type="checkbox"
                          checked={formData.preferences.includes(company.id)}
                          onChange={() => handleCompanyToggle(company.id)}
                          disabled={!formData.preferences.includes(company.id) && formData.preferences.length >= 6}
                        />
                        <span>{company.company_name || `Company #${company.id}`}</span>
                      </label>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div>
                <input
                  type="text"
                  placeholder="Enter 6 company ids (e.g. 12, 18, 7, 9, 21, 5)"
                  value={manualPrefText}
                  onChange={(e) => handleManualPrefsChange(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    marginBottom: "12px",
                    border: "2px solid #e0e0e0",
                    borderRadius: "6px",
                    fontSize: "14px",
                  }}
                />
                <div style={{ fontSize: 12, color: "#777", marginTop: -6, marginBottom: 10 }}>
                  Company list not loaded — you can still register by entering the exact company ids.
                </div>
              </div>
            )}
            <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
              Selected: {formData.preferences.length} / 6
            </div>
            {errors.preferences && <span className="error-message">{errors.preferences}</span>}
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button type="submit">{isEditMode ? "Update" : "Save"}</button>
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