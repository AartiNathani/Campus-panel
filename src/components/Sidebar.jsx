export default function Sidebar({ onAddStudent }) {
  return (
    <div className="sidebar">
      <h3>Campus Panel</h3>
      <button onClick={onAddStudent}>Add Student</button>
    </div>
  );
}