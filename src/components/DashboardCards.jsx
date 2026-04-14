export default function DashboardCards({ allCount = 0 }) {
  return (
    <div className="cards">
      <div className="card">
        <div>Total Applications</div>
        <strong>{allCount}</strong>
      </div>
    </div>
  );
}