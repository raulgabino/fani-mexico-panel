export default function ShapeFilter({ shapes, selectedShape, onChange }) {
  return (
    <div className="filter-group">
      <label className="filter-label">Forma</label>
      <select
        className="shape-select"
        value={selectedShape || ''}
        onChange={e => onChange(e.target.value || null)}
      >
        <option value="">Todas las formas</option>
        {shapes.map(s => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    </div>
  );
}
