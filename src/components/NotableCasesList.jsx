const LEVEL_COLORS = {
  oficial: '#f59e0b',
  hemerografico: '#a78bfa',
  ciudadano: '#22d3ee',
};

export default function NotableCasesList({ cases, selectedCase, onSelect }) {
  if (!cases || cases.length === 0) return null;

  return (
    <div className="notable-list">
      <h3 className="section-title">Casos Documentados</h3>
      <div className="notable-cards">
        {cases.map(c => {
          const color = LEVEL_COLORS[c.evidence_level] || '#22d3ee';
          const isActive = selectedCase?.id === c.id;
          return (
            <button
              key={c.id}
              className={`notable-card ${isActive ? 'active' : ''}`}
              style={{
                borderColor: isActive ? color : undefined,
                background: isActive ? `${color}10` : undefined,
              }}
              onClick={() => onSelect(isActive ? null : c)}
            >
              <span
                className="notable-dot"
                style={{ background: color }}
              />
              <div className="notable-card-body">
                <span className="notable-card-title">{c.title}</span>
                <span className="notable-card-meta">
                  {c.date.slice(0, 4)} · {c.location.split(',')[0]}
                </span>
              </div>
              <span
                className="notable-card-badge"
                style={{ color, borderColor: `${color}40`, background: `${color}15` }}
              >
                {c.evidence_level === 'oficial' ? 'Oficial' :
                 c.evidence_level === 'hemerografico' ? 'Prensa' : 'Ciudadano'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
