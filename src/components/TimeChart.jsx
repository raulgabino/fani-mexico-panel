import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { COLORS, YEAR_MIN, YEAR_MAX } from '../utils/constants';

export default function TimeChart({ yearCounts, yearRange }) {
  const svgRef = useRef(null);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 16, right: 16, bottom: 30, left: 40 };
    const width = 800;
    const height = 160;
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    // Build full year array
    const years = [];
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
      years.push({ year: y, count: yearCounts.get(y) || 0 });
    }

    const x = d3.scaleBand()
      .domain(years.map(d => d.year))
      .range([0, innerW])
      .padding(0.2);

    const maxCount = Math.max(1, ...years.map(d => d.count));
    const y = d3.scaleLinear()
      .domain([0, maxCount])
      .nice()
      .range([innerH, 0]);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Bars
    g.selectAll('rect')
      .data(years)
      .join('rect')
      .attr('x', d => x(d.year))
      .attr('y', d => y(d.count))
      .attr('width', x.bandwidth())
      .attr('height', d => innerH - y(d.count))
      .attr('fill', d =>
        d.year >= yearRange[0] && d.year <= yearRange[1]
          ? COLORS.accent
          : COLORS.panelBorder
      )
      .attr('rx', 1)
      .attr('opacity', d =>
        d.year >= yearRange[0] && d.year <= yearRange[1] ? 1 : 0.3
      );

    // X axis - show every 5th or 10th year
    const tickValues = years
      .filter(d => d.year % 10 === 0)
      .map(d => d.year);

    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x).tickValues(tickValues).tickSize(0))
      .call(g => g.select('.domain').remove())
      .selectAll('text')
      .attr('fill', COLORS.textMuted)
      .attr('font-size', 11);

    // Y axis
    g.append('g')
      .call(d3.axisLeft(y).ticks(4).tickSize(-innerW))
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('.tick line')
        .attr('stroke', COLORS.panelBorder)
        .attr('stroke-dasharray', '2,2'))
      .selectAll('text')
      .attr('fill', COLORS.textMuted)
      .attr('font-size', 11);

  }, [yearCounts, yearRange]);

  return (
    <div className="time-chart">
      <h3 className="section-title">Avistamientos por Año</h3>
      <svg
        ref={svgRef}
        viewBox="0 0 800 160"
        style={{ width: '100%', height: 'auto' }}
      />
    </div>
  );
}
