import * as d3 from 'd3';
import { COLORS } from './constants';

export function createColorScale(maxCount) {
  if (maxCount === 0) return () => COLORS.stateEmpty;
  return d3.scaleSequential()
    .domain([0, maxCount])
    .interpolator(d3.interpolateRgbBasis([
      COLORS.stateEmpty,
      '#0e4429',
      '#1a6b3c',
      '#2ea043',
      COLORS.accent,
    ]));
}

export function createProjection(geojson, width, height) {
  return d3.geoMercator()
    .fitSize([width, height], geojson);
}
