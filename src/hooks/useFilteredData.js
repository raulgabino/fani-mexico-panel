import { useMemo } from 'react';

export function useFilteredData(sightings, yearRange, selectedShape) {
  return useMemo(() => {
    if (!sightings || sightings.length === 0) {
      return {
        filtered: [],
        stateCounts: new Map(),
        yearCounts: new Map(),
        shapes: [],
        maxStateCount: 0,
      };
    }

    // All unique shapes (unfiltered)
    const shapes = [...new Set(sightings.map(s => s.shape).filter(Boolean))].sort();

    // Apply filters
    const filtered = sightings.filter(s => {
      if (s.year != null && (s.year < yearRange[0] || s.year > yearRange[1])) return false;
      if (selectedShape && s.shape !== selectedShape) return false;
      return true;
    });

    // Per-state counts
    const stateCounts = new Map();
    for (const s of filtered) {
      stateCounts.set(s.state_code, (stateCounts.get(s.state_code) || 0) + 1);
    }

    // Per-year counts
    const yearCounts = new Map();
    for (const s of filtered) {
      if (s.year != null) {
        yearCounts.set(s.year, (yearCounts.get(s.year) || 0) + 1);
      }
    }

    const maxStateCount = Math.max(0, ...stateCounts.values());

    return { filtered, stateCounts, yearCounts, shapes, maxStateCount };
  }, [sightings, yearRange, selectedShape]);
}
