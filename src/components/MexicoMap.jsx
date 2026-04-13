import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { createColorScale } from '../utils/geo';
import { COLORS } from '../utils/constants';

const EVIDENCE_COLORS = {
  oficial: '#f59e0b',
  hemerografico: '#a78bfa',
  ciudadano: '#22d3ee',
};

// Star path generator for marker
function starPath(cx, cy, r) {
  const points = 5;
  const inner = r * 0.4;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? r : inner;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    d += (i === 0 ? 'M' : 'L') + x + ',' + y;
  }
  return d + 'Z';
}

export default function MexicoMap({
  topoData,
  stateCounts,
  maxStateCount,
  selectedState,
  notableCases = [],
  selectedCase,
  onStateClick,
  onStateHover,
  onStateLeave,
  onCaseClick,
  onCaseHover,
  onCaseLeave,
}) {
  const svgRef = useRef(null);
  const projectionRef = useRef(null);
  const width = 960;
  const height = 480;

  // Draw base map
  useEffect(() => {
    if (!topoData) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const geojson = topojson.feature(topoData, topoData.objects.states);
    const projection = d3.geoMercator().fitExtent(
      [[10, 10], [width - 10, height - 10]],
      geojson
    );
    projectionRef.current = projection;
    const pathGenerator = d3.geoPath().projection(projection);
    const colorScale = createColorScale(maxStateCount);

    const mesh = topojson.mesh(topoData, topoData.objects.states, (a, b) => a !== b);

    // States layer
    const gStates = svg.append('g').attr('class', 'states-layer');

    gStates.selectAll('path.state')
      .data(geojson.features)
      .join('path')
      .attr('class', 'state')
      .attr('d', pathGenerator)
      .attr('fill', d => {
        const count = stateCounts.get(d.properties.state_code) || 0;
        return count > 0 ? colorScale(count) : COLORS.stateEmpty;
      })
      .attr('stroke', COLORS.stateBorder)
      .attr('stroke-width', 0.5)
      .attr('cursor', 'pointer')
      .style('transition', 'fill 0.3s ease')
      .on('mouseenter', (event, d) => {
        const count = stateCounts.get(d.properties.state_code) || 0;
        d3.select(event.currentTarget)
          .attr('stroke', COLORS.accent)
          .attr('stroke-width', 1.5);
        onStateHover(d.properties, count, event);
      })
      .on('mousemove', (event, d) => {
        const count = stateCounts.get(d.properties.state_code) || 0;
        onStateHover(d.properties, count, event);
      })
      .on('mouseleave', (event) => {
        d3.select(event.currentTarget)
          .attr('stroke', COLORS.stateBorder)
          .attr('stroke-width', 0.5);
        onStateLeave();
      })
      .on('click', (event, d) => {
        onStateClick(d.properties.state_code);
      });

    // Internal borders
    gStates.append('path')
      .datum(mesh)
      .attr('d', pathGenerator)
      .attr('fill', 'none')
      .attr('stroke', COLORS.stateBorder)
      .attr('stroke-width', 0.5)
      .attr('pointer-events', 'none');

    // Notable cases markers layer
    svg.append('g').attr('class', 'notable-layer');

  }, [topoData, stateCounts, maxStateCount, onStateClick, onStateHover, onStateLeave]);

  // Draw notable case markers (separate effect so they update independently)
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const gNotable = svg.select('g.notable-layer');
    if (gNotable.empty() || !projectionRef.current) return;

    gNotable.selectAll('*').remove();
    const projection = projectionRef.current;

    if (!notableCases || notableCases.length === 0) return;

    const markers = gNotable.selectAll('g.case-marker')
      .data(notableCases, d => d.id)
      .join('g')
      .attr('class', 'case-marker')
      .attr('transform', d => {
        const [x, y] = projection([d.lon, d.lat]);
        return `translate(${x},${y})`;
      })
      .attr('cursor', 'pointer');

    // Glow circle behind star
    markers.append('circle')
      .attr('r', 14)
      .attr('fill', d => EVIDENCE_COLORS[d.evidence_level] || COLORS.cyan)
      .attr('opacity', 0.15);

    // Pulsing ring
    markers.append('circle')
      .attr('r', 10)
      .attr('fill', 'none')
      .attr('stroke', d => EVIDENCE_COLORS[d.evidence_level] || COLORS.cyan)
      .attr('stroke-width', 1)
      .attr('opacity', 0.4);

    // Star
    markers.append('path')
      .attr('d', starPath(0, 0, 7))
      .attr('fill', d => EVIDENCE_COLORS[d.evidence_level] || COLORS.cyan)
      .attr('stroke', '#0a0e1a')
      .attr('stroke-width', 0.5);

    // Interactions
    markers
      .on('mouseenter', function (event, d) {
        d3.select(this).select('circle').attr('opacity', 0.35);
        d3.select(this).select('path')
          .transition().duration(150)
          .attr('d', starPath(0, 0, 10));
        if (onCaseHover) onCaseHover(d, event);
      })
      .on('mousemove', function (event, d) {
        if (onCaseHover) onCaseHover(d, event);
      })
      .on('mouseleave', function (event, d) {
        d3.select(this).select('circle').attr('opacity', 0.15);
        d3.select(this).select('path')
          .transition().duration(150)
          .attr('d', starPath(0, 0, 7));
        if (onCaseLeave) onCaseLeave();
      })
      .on('click', function (event, d) {
        event.stopPropagation();
        if (onCaseClick) onCaseClick(d);
      });

    // Highlight selected case
    markers.select('path')
      .attr('d', d => starPath(0, 0, selectedCase?.id === d.id ? 10 : 7));
    markers.filter(d => selectedCase?.id === d.id)
      .select('circle')
      .attr('opacity', 0.4)
      .attr('r', 16);

  }, [notableCases, selectedCase, onCaseClick, onCaseHover, onCaseLeave]);

  // Highlight selected state
  useEffect(() => {
    if (!svgRef.current) return;
    d3.select(svgRef.current)
      .selectAll('path.state')
      .attr('stroke', d =>
        d.properties.state_code === selectedState ? COLORS.cyan : COLORS.stateBorder
      )
      .attr('stroke-width', d =>
        d.properties.state_code === selectedState ? 2 : 0.5
      );
  }, [selectedState]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto' }}
    />
  );
}
