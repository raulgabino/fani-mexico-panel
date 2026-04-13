export default function StatsBar({ total, notableCount = 0, yearRange, selectedShape }) {
  return (
    <div className="stats-bar">
      <div className="stats-total">
        <span className="stats-number">{total}</span>
        <span className="stats-label">NUFORC</span>
      </div>
      {notableCount > 0 && (
        <div className="stats-total stats-notable">
          <span className="stats-number notable-number">{notableCount}</span>
          <span className="stats-label">notables</span>
        </div>
      )}
      <div className="stats-filters">
        <span className="stats-tag">{yearRange[0]}–{yearRange[1]}</span>
        {selectedShape && <span className="stats-tag">{selectedShape}</span>}
      </div>
    </div>
  );
}
