export default function LayerToggle({ showNotable, onChange }) {
  return (
    <div className="filter-group">
      <label className="filter-label">Capas</label>
      <label className="layer-toggle">
        <input
          type="checkbox"
          checked={showNotable}
          onChange={e => onChange(e.target.checked)}
        />
        <span className="toggle-track">
          <span className="toggle-thumb" />
        </span>
        <span className="toggle-label">Casos notables</span>
      </label>
    </div>
  );
}
