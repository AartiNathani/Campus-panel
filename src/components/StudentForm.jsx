import { useState, useEffect } from "react";

const ALL_COMPANIES = [
  "TCS",
  "Infosys",
  "Wipro",
  "Accenture",
  "Capgemini",
  "IBM",
  "Microsoft",
  "Google",
  "Amazon",
  "Oracle",
  "Cognizant",
  "Tech Mahindra"
];

export default function StudentForm({ onClose, onSave, initialData = null, isEditMode = false }) {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    companies: []
  });
  const [errors, setErrors] = useState({});
  const [companySearch, setCompanySearch] = useState("");

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        phone: initialData.phone || "",
        email: initialData.email || "",
        companies: initialData.companies || []
      });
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

  const handleCompanyToggle = (companyName) => {
    setFormData(prev => {
      const currentCompanies = prev.companies || [];
      const isSelected = currentCompanies.includes(companyName);
      
      let newCompanies;
      if (isSelected) {
        // Remove company if already selected
        newCompanies = currentCompanies.filter(c => c !== companyName);
      } else {
        // Add company if not selected (max 6)
        if (currentCompanies.length >= 6) {
          return prev; // Don't allow more than 6
        }
        newCompanies = [...currentCompanies, companyName];
      }
      
      return {
        ...prev,
        companies: newCompanies
      };
    });
    
    // Clear error when user selects/deselects
    if (errors.companies) {
      setErrors(prev => ({
        ...prev,
        companies: ""
      }));
    }
  };

  const filteredCompanies = ALL_COMPANIES.filter(company =>
    company.toLowerCase().includes(companySearch.toLowerCase())
  );

  // Check if form is completely filled and valid
  const isFormValid = () => {
    return (
      formData.name.trim() !== "" &&
      validatePhone(formData.phone) &&
      validateEmail(formData.email) &&
      formData.companies.length === 6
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
    if (!formData.companies || formData.companies.length !== 6) {
      newErrors.companies = "Please select exactly 6 companies";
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
      companies: []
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
                  <label key={company} className="company-checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.companies.includes(company)}
                      onChange={() => handleCompanyToggle(company)}
                      disabled={!formData.companies.includes(company) && formData.companies.length >= 6}
                    />
                    <span>{company}</span>
                  </label>
                ))
              )}
            </div>
            <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
              Selected: {formData.companies.length} / 6
            </div>
            {errors.companies && <span className="error-message">{errors.companies}</span>}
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