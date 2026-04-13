import { COLORS } from '../utils/constants';

export default function StatePanel({ stateName, sightings, onClose }) {
  if (!stateName) return null;

  const sorted = [...sightings].sort((a, b) => (b.year || 0) - (a.year || 0));

  return (
    <div className="state-panel">
      <div className="state-panel-header">
        <h2>{stateName}</h2>
        <button className="close-btn" onClick={onClose}>&times;</button>
      </div>
      <div className="state-panel-count">
        {sorted.length} {sorted.length === 1 ? 'avistamiento' : 'avistamientos'}
      </div>
      <div className="state-panel-list">
        {sorted.length === 0 && (
          <div style={{ color: COLORS.textMuted, padding: '20px 0', textAlign: 'center' }}>
            Sin registros para los filtros actuales
          </div>
        )}
        {sorted.map(s => (
          <div key={s.id} className="sighting-card">
            <div className="sighting-meta">
              <span className="sighting-date">{s.datetime}</span>
              {s.shape && <span className="sighting-shape">{s.shape}</span>}
            </div>
            {s.city && <div className="sighting-city">{s.city}</div>}
            <div className="sighting-desc">{s.comments}</div>
            {s.duration_text && (
              <div className="sighting-duration">Duración: {s.duration_text}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
