export default function Sidebar({ onAddStudent, onHelpDesk }) {
  return (
    <div className="sidebar">
      <h3>Campus Verification</h3>
      <button onClick={onAddStudent}>Student Registration</button>
      <button onClick={onHelpDesk} style={{ marginTop: '12px' }}>Help Desk</button>
    </div>
  );
}