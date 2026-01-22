export default function DashboardCards({ allCount = 0, selectedCount = 0, rejectedCount = 0 }) {
  return (
    <div className="cards">
      <div className="card">
        <div>All Students</div>
        <strong>{allCount}</strong>
      </div>
      <div className="card">
        <div>Selected</div>
        <strong>{selectedCount}</strong>
      </div>
      <div className="card">
        <div>Rejected</div>
        <strong>{rejectedCount}</strong>
      </div>
    </div>
  );
}