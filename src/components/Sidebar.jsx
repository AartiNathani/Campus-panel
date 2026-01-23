export default function Sidebar({ onAddStudent }) {
  return (
    <div className="sidebar">
      <h3>Campus Verification</h3>
      <button onClick={onAddStudent}>Student Registration</button>
    </div>
  );
}