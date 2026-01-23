import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";

const LOCATIONS = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Chennai",
  "Pune",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
  "Surat"
];

const COMPANIES = [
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

const SALARY_RANGES = [
  "10000-15000",
  "15000-25000",
  "25000-35000",
  "Above 35000"
];

// Dummy company data
const DUMMY_COMPANY_DATA = [
  {
    id: 1,
    companyName: "TCS",
    location: "Mumbai",
    age: "18-25",
    gender: "male",
    education10th: "Yes",
    education12th: "Yes",
    educationITI: "Yes",
    educationDiploma: "-",
    educationGraduate: "Yes",
    educationBtech: "Yes",
    salary: "25000-35000",
  },
  {
    id: 2,
    companyName: "Infosys",
    location: "Bangalore",
    age: "20-28",
    gender: "Both",
    education10th: "Yes",
    education12th: "Yes",
    educationITI: "No",
    educationDiploma: "Yes",
    educationGraduate: "-",
    educationBtech: "Yes",
    salary: "Above 35000",
  },
  {
    id: 3,
    companyName: "Wipro",
    location: "Pune",
    age: "18-30",
    gender: "Both",
    education10th: "Yes",
    education12th: "-",
    educationITI: "Yes",
    educationDiploma: "Yes",
    educationGraduate: "Yes",
    educationBtech: "Yes",
    salary: "15000-25000",
  },
  {
    id: 4,
    companyName: "Accenture",
    location: "Delhi",
    age: "21-27",
    gender: "female",
    education10th: "-",
    education12th: "Yes",
    educationITI: "No",
    educationDiploma: "-",
    educationGraduate: "Yes",
    educationBtech: "Yes",
    salary: "25000-35000",
  },
  {
    id: 5,
    companyName: "Capgemini",
    location: "Hyderabad",
    age: "19-26",
    gender: "male",
    education10th: "Yes",
    education12th: "Yes",
    educationITI: "Yes",
    educationDiploma: "Yes",
    educationGraduate: "Yes",
    educationBtech: "Yes",
    salary: "20000-30000"
  }
];

export default function HelpDesk() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    location: "",
    gender: "",
    education: "",
    salaryRange: ""
  });
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearch = () => {
    setIsSearching(true);
    
    // Simulate search - in real app, this would be an API call
    setTimeout(() => {
      // If no filters selected, show all companies
      const hasFilters = filters.location || filters.gender || filters.education || filters.salaryRange;
      
      if (!hasFilters) {
        setResults(DUMMY_COMPANY_DATA);
        setIsSearching(false);
        return;
      }
      
      // Filter companies based on selected filters
      let filteredCompanies = DUMMY_COMPANY_DATA.filter(company => {
        let matches = true;
        
        // Location filter
        if (filters.location) {
          matches = matches && (company.location === filters.location);
        }
        
        // Gender filter - if company accepts "Both", it matches any gender filter
        if (filters.gender) {
          // All companies in dummy data have "Both", so they match any gender
          matches = matches && (company.gender === "Both" || company.gender.toLowerCase() === filters.gender);
        }
        
        // Education filter
        if (filters.education) {
          if (filters.education === "10") {
            matches = matches && (company.education10th === "Yes");
          } else if (filters.education === "12") {
            matches = matches && (company.education12th === "Yes");
          } else if (filters.education === "iti") {
            matches = matches && (company.educationITI === "Yes");
          } else if (filters.education === "diploma") {
            matches = matches && (company.educationDiploma === "Yes");
          } else if (filters.education === "graduation") {
            matches = matches && (company.educationGraduate === "Yes");
          }
        }
        
        // Salary range filter
        if (filters.salaryRange) {
          if (filters.salaryRange === "Above 35000") {
            matches = matches && (company.salary === "Above 35000");
          } else {
            // For ranges, check exact match first
            if (company.salary === filters.salaryRange) {
              matches = matches && true;
            } else if (company.salary === "Above 35000") {
              // Above 35000 matches all lower ranges
              matches = matches && true;
            } else {
              // Check if ranges overlap by comparing the strings
              // Simple approach: if company salary contains filter range or vice versa
              matches = matches && (
                company.salary.includes(filters.salaryRange) || 
                filters.salaryRange.includes(company.salary.split("-")[0])
              );
            }
          }
        }
        
        return matches;
      });
      
      console.log("Filters:", filters);
      console.log("Filtered companies:", filteredCompanies);
      
      setResults(filteredCompanies);
      setIsSearching(false);
    }, 500);
  };

  const handleReset = () => {
    setFilters({
      location: "",
      gender: "",
      education: "",
      salaryRange: ""
    });
    setResults([]);
  };

  return (
    <div className="layout">
      <Sidebar
        onAddStudent={() => navigate("/")}
        onHelpDesk={() => navigate("/helpdesk")}
      />
      <div className="content">
        <h1 style={{ 
          fontSize: '32px', 
          fontWeight: '600', 
          color: '#00395B',
          marginBottom: '30px'
        }}>
          Helpdesk
        </h1>

        <div className="helpdesk-filters">
          <div className="filter-row">
            <div className="filter-group">
              <label>Location</label>
              <select
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                className="filter-select"
              >
                <option value="">Select Location</option>
                {LOCATIONS.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Gender</label>
              <select
                value={filters.gender}
                onChange={(e) => handleFilterChange('gender', e.target.value)}
                className="filter-select"
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Education</label>
              <select
                value={filters.education}
                onChange={(e) => handleFilterChange('education', e.target.value)}
                className="filter-select"
              >
                <option value="">Select Education</option>
                <option value="10">10th</option>
                <option value="12">12th</option>
                <option value="iti">ITI</option>
                <option value="diploma">Diploma</option>
                <option value="graduation">Graduation</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Salary Range</label>
              <select
                value={filters.salaryRange}
                onChange={(e) => handleFilterChange('salaryRange', e.target.value)}
                className="filter-select"
              >
                <option value="">Select Salary Range</option>
                {SALARY_RANGES.map(range => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="filter-row filter-actions-row">
            <button 
              onClick={handleSearch} 
              className="search-btn"
              disabled={isSearching}
            >
              {isSearching ? "Searching..." : "Search"}
            </button>
            <button 
              onClick={handleReset} 
              className="reset-btn"
            >
              Reset
            </button>
          </div>
        </div>

        {results.length > 0 && (
          <div className="helpdesk-results">
            <h2 style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: '#00395B',
              marginBottom: '20px'
            }}>
              Search Results ({results.length} companies found)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="helpdesk-table">
                <thead>
                  <tr>
                    <th>Company Name</th>
                    <th>Location</th>
                    <th>Age</th>
                    <th>Male/Female</th>
                    <th>10th</th>
                    <th>12th</th>
                    <th>ITI</th>
                    <th>Diploma</th>
                    <th>Graduate</th>
                    <th>Btech</th>
                    <th>Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((company) => (
                    <tr key={company.id}>
                      <td>{company.companyName}</td>
                      <td>{company.location}</td>
                      <td>{company.age}</td>
                      <td>{company.gender}</td>
                      <td>{company.education10th}</td>
                      <td>{company.education12th}</td>
                      <td>{company.educationITI}</td>
                      <td>{company.educationDiploma}</td>
                      <td>{company.educationGraduate}</td>
                      <td>{company.educationBtech}</td>
                      <td>{company.salary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {results.length === 0 && !isSearching && Object.values(filters).some(f => f !== "") && (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px', 
            color: '#666',
            marginTop: '30px'
          }}>
            No companies found matching your criteria
          </div>
        )}
      </div>
    </div>
  );
}

