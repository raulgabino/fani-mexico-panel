import { COLORS, YEAR_MIN, YEAR_MAX } from '../utils/constants';

export default function TimeSlider({ yearRange, onChange }) {
  return (
    <div className="filter-group">
      <label className="filter-label">Periodo</label>
      <div className="slider-container">
        <span className="slider-value">{yearRange[0]}</span>
        <div className="dual-slider">
          <input
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            value={yearRange[0]}
            onChange={e => {
              const val = parseInt(e.target.value, 10);
              if (val <= yearRange[1]) onChange([val, yearRange[1]]);
            }}
            className="range-input range-min"
          />
          <input
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            value={yearRange[1]}
            onChange={e => {
              const val = parseInt(e.target.value, 10);
              if (val >= yearRange[0]) onChange([yearRange[0], val]);
            }}
            className="range-input range-max"
          />
        </div>
        <span className="slider-value">{yearRange[1]}</span>
      </div>
    </div>
  );
}
