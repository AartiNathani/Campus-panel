export default function Sidebar({ onAddStudent, onHelpDesk, onLogout }) {
  return (
    <div className="sidebar">
      <div className="sidebar-brand">
        <h3>Campus Verification</h3>
        <p>Drive Operations Panel</p>
      </div>
      <div className="sidebar-actions">
        <button onClick={onAddStudent}>Student Registration</button>
        <button onClick={onHelpDesk} className="sidebar-secondary-btn">Help Desk</button>
      </div>
      <div className="sidebar-spacer" />
      <button className="sidebar-logout-btn" onClick={onLogout}>Logout</button>
    </div>
  );
}