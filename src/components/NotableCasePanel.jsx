import { COLORS } from '../utils/constants';

const LEVEL_COLORS = {
  oficial: '#f59e0b',
  hemerografico: '#a78bfa',
  ciudadano: '#22d3ee',
};

export default function NotableCasePanel({ caseData, onClose }) {
  if (!caseData) return null;

  const levelColor = LEVEL_COLORS[caseData.evidence_level] || COLORS.cyan;

  return (
    <div className="state-panel notable-case-panel">
      <div className="state-panel-header">
        <h2>{caseData.title}</h2>
        <button className="close-btn" onClick={onClose}>&times;</button>
      </div>

      <div className="case-meta">
        <span
          className="evidence-badge"
          style={{ background: `${levelColor}20`, color: levelColor, borderColor: `${levelColor}40` }}
        >
          {caseData.evidence_label}
        </span>
        <span className="case-date">{caseData.date}</span>
      </div>

      <div className="case-location">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={COLORS.textMuted} strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <span>{caseData.location}</span>
      </div>

      {caseData.shape && (
        <div className="case-shape">
          <span className="sighting-shape">{caseData.shape}</span>
        </div>
      )}

      <div className="case-summary">
        {caseData.summary}
      </div>

      <div className="case-source">
        <span className="source-label">Fuente:</span> {caseData.source}
      </div>
    </div>
  );
}
