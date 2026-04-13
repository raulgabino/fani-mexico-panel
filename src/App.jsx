import { useState, useEffect, useCallback } from 'react';
import MexicoMap from './components/MexicoMap';
import Tooltip from './components/Tooltip';
import StatePanel from './components/StatePanel';
import NotableCasePanel from './components/NotableCasePanel';
import TimeSlider from './components/TimeSlider';
import ShapeFilter from './components/ShapeFilter';
import LayerToggle from './components/LayerToggle';
import TimeChart from './components/TimeChart';
import StatsBar from './components/StatsBar';
import NotableCasesList from './components/NotableCasesList';
import { useFilteredData } from './hooks/useFilteredData';
import { DEFAULT_YEAR_RANGE } from './utils/constants';

export default function App() {
  const [topoData, setTopoData] = useState(null);
  const [sightings, setSightings] = useState([]);
  const [notableCases, setNotableCases] = useState([]);
  const [yearRange, setYearRange] = useState(DEFAULT_YEAR_RANGE);
  const [selectedShape, setSelectedShape] = useState(null);
  const [selectedState, setSelectedState] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showNotable, setShowNotable] = useState(true);
  const [tooltip, setTooltip] = useState({ visible: false, info: null });

  // Load data
  useEffect(() => {
    Promise.all([
      fetch('/mexico-states.json').then(r => r.json()),
      fetch('/mexico-sightings.json').then(r => r.json()),
      fetch('/mexico-notable-cases.json').then(r => r.json()),
    ]).then(([topo, data, notable]) => {
      setTopoData(topo);
      setSightings(data.sightings);
      setNotableCases(notable.cases);
    });
  }, []);

  const { filtered, stateCounts, yearCounts, shapes, maxStateCount } =
    useFilteredData(sightings, yearRange, selectedShape);

  const handleStateClick = useCallback((stateCode) => {
    setSelectedCase(null);
    setSelectedState(prev => prev === stateCode ? null : stateCode);
  }, []);

  const handleCaseClick = useCallback((caseData) => {
    setSelectedState(null);
    setSelectedCase(prev => prev?.id === caseData.id ? null : caseData);
  }, []);

  const handleStateHover = useCallback((props, count, event) => {
    setTooltip({
      visible: true,
      info: {
        name: props.state_name,
        count,
        x: event.clientX,
        y: event.clientY,
      },
    });
  }, []);

  const handleStateLeave = useCallback(() => {
    setTooltip({ visible: false, info: null });
  }, []);

  // Get selected state info
  const selectedStateName = selectedState && topoData
    ? topoData.objects.states.geometries
        .find(g => g.properties.state_code === selectedState)
        ?.properties.state_name
    : null;

  const selectedSightings = selectedState
    ? filtered.filter(s => s.state_code === selectedState)
    : [];

  return (
    <div className="app">
      <header className="app-header">
        <h1>Fenómenos Aéreos No Identificados en México</h1>
        <p className="subtitle">Panel histórico de avistamientos reportados — Datos NUFORC + Casos documentados</p>
      </header>

      <div className="controls">
        <TimeSlider yearRange={yearRange} onChange={setYearRange} />
        <ShapeFilter
          shapes={shapes}
          selectedShape={selectedShape}
          onChange={setSelectedShape}
        />
        <LayerToggle showNotable={showNotable} onChange={setShowNotable} />
        <StatsBar
          total={filtered.length}
          notableCount={notableCases.length}
          yearRange={yearRange}
          selectedShape={selectedShape}
        />
      </div>

      <div className="main-content">
        <div className="map-container">
          <MexicoMap
            topoData={topoData}
            stateCounts={stateCounts}
            maxStateCount={maxStateCount}
            selectedState={selectedState}
            notableCases={showNotable ? notableCases : []}
            selectedCase={selectedCase}
            onStateClick={handleStateClick}
            onStateHover={handleStateHover}
            onStateLeave={handleStateLeave}
            onCaseClick={handleCaseClick}
            onCaseHover={(c, event) => setTooltip({
              visible: true,
              info: { name: c.title, count: null, notable: true, level: c.evidence_label, x: event.clientX, y: event.clientY },
            })}
            onCaseLeave={() => setTooltip({ visible: false, info: null })}
          />
        </div>
        {selectedCase && (
          <NotableCasePanel
            caseData={selectedCase}
            onClose={() => setSelectedCase(null)}
          />
        )}
        {selectedState && !selectedCase && (
          <StatePanel
            stateName={selectedStateName}
            sightings={selectedSightings}
            onClose={() => setSelectedState(null)}
          />
        )}
      </div>

      {showNotable && (
        <NotableCasesList
          cases={notableCases}
          selectedCase={selectedCase}
          onSelect={(c) => {
            setSelectedState(null);
            setSelectedCase(c);
          }}
        />
      )}

      <TimeChart yearCounts={yearCounts} yearRange={yearRange} />

      <Tooltip info={tooltip.info} visible={tooltip.visible} />

      <footer className="app-footer">
        <span>Fuentes: NUFORC · SEDENA/FAM · Prensa · Grokipedia</span>
        <span>Capas: Ciudadano estructurado + Casos notables</span>
      </footer>
    </div>
  );
}
