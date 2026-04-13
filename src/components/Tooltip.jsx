import { COLORS } from '../utils/constants';

const LEVEL_COLORS = {
  'Oficial (FAM/SEDENA)': '#f59e0b',
  'Hemerográfico': '#a78bfa',
  'Ciudadano masivo': '#22d3ee',
  'Ciudadano individual': '#22d3ee',
};

export default function Tooltip({ info, visible }) {
  if (!visible || !info) return null;

  const isNotable = info.notable;
  const borderColor = isNotable
    ? (LEVEL_COLORS[info.level] || COLORS.cyan)
    : COLORS.accent;

  return (
    <div
      style={{
        position: 'fixed',
        left: info.x + 15,
        top: info.y - 10,
        background: 'rgba(15, 23, 42, 0.95)',
        border: `1px solid ${borderColor}`,
        borderRadius: 6,
        padding: '8px 12px',
        pointerEvents: 'none',
        zIndex: 1000,
        minWidth: 120,
      }}
    >
      <div style={{ color: COLORS.heading, fontWeight: 600, fontSize: 13 }}>
        {info.name}
      </div>
      {isNotable ? (
        <div style={{ color: borderColor, fontSize: 12, fontWeight: 600, marginTop: 2 }}>
          {info.level}
        </div>
      ) : (
        <div style={{ color: COLORS.accent, fontSize: 14, fontWeight: 700, marginTop: 2 }}>
          {info.count} {info.count === 1 ? 'avistamiento' : 'avistamientos'}
        </div>
      )}
    </div>
  );
}
