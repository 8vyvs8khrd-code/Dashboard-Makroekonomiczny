import { IndicatorPoint, IndicatorSeries, YearRange } from '../types/series';

export interface YScaleResult {
  min: number;
  max: number;
  ticks: number[];
}

export interface ChartSegment {
  coords: Array<{ x: number; y: number; point: IndicatorPoint; index: number }>;
}

const numberFormatter = new Intl.NumberFormat('pl-PL', {
  maximumFractionDigits: 4,
});

export function formatNumericValue(value: number): string {
  const safe = value === 0 ? 0 : value;
  const formatted = numberFormatter.format(safe);
  return formatted === '-0' ? '0' : formatted;
}

export function formatYAxisLabel(unit: string): string {
  const trimmed = unit.trim();
  return trimmed ? `Wartość (${trimmed})` : 'Wartość';
}

export function filterSeriesByYearRange(
  series: IndicatorSeries,
  yearRange: YearRange | null,
): IndicatorPoint[] {
  if (!yearRange) {
    return series.points;
  }
  return series.points.filter(
    (point) => point.year >= yearRange.from && point.year <= yearRange.to,
  );
}

function niceStep(range: number, targetTickCount: number): number {
  const safeRange = range > 0 ? range : 1;
  const roughStep = safeRange / Math.max(1, targetTickCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const fraction = roughStep / magnitude;

  let niceFraction: number;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 2.5) niceFraction = 2.5;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;

  return niceFraction * magnitude;
}

export function computeNiceYScale(values: number[]): YScaleResult {
  if (values.length === 0) {
    return { min: 0, max: 10, ticks: [0, 2, 4, 6, 8, 10] };
  }

  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const dataSpan = dataMax - dataMin;

  const pad =
    dataSpan === 0
      ? dataMin === 0
        ? 1
        : Math.abs(dataMin) * 0.05
      : dataSpan * 0.05;

  // Start Y-axis at the data minimum with small padding (clamped at 0 if data is non-negative and padding crosses 0)
  const rawMin = dataMin >= 0 ? Math.max(0, dataMin - pad) : dataMin - pad;
  const min = rawMin === 0 ? 0 : rawMin;
  const max = dataMax + pad === 0 ? 0 : dataMax + pad;

  const step = niceStep(max - min, 6);
  const firstTick = Math.ceil((min - step * 1e-9) / step) * step;
  const lastTick = Math.floor((max + step * 1e-9) / step) * step;

  const ticks: number[] = [];
  const precisionFix = 1e10;
  for (let val = firstTick; val <= lastTick + step * 1e-6; val += step) {
    const roundedRaw = Math.round(val * precisionFix) / precisionFix;
    const rounded = roundedRaw === 0 ? 0 : roundedRaw;
    if (rounded >= min - step * 1e-6 && rounded <= max + step * 1e-6) {
      ticks.push(rounded);
    }
  }

  if (ticks.length === 0) {
    const tMin = Math.round(dataMin * precisionFix) / precisionFix;
    const tMax = Math.round(dataMax * precisionFix) / precisionFix;
    ticks.push(tMin === 0 ? 0 : tMin, tMax === 0 ? 0 : tMax);
  }

  return {
    min,
    max,
    ticks,
  };
}

/**
 * Dzieli punkty na ciągłe segmenty liniowe.
 * Każda pusta wartość (value === null) przerywa linię, zachowując przerwę jako brak danych.
 */
export function buildLineSegments(
  points: IndicatorPoint[],
  getX: (point: IndicatorPoint, index: number) => number,
  getY: (value: number) => number,
): ChartSegment[] {
  const segments: ChartSegment[] = [];
  let current: ChartSegment['coords'] = [];

  points.forEach((point, index) => {
    if (point.value === null) {
      if (current.length > 0) {
        segments.push({ coords: current });
        current = [];
      }
      return;
    }

    current.push({
      x: getX(point, index),
      y: getY(point.value),
      point,
      index,
    });
  });

  if (current.length > 0) {
    segments.push({ coords: current });
  }

  return segments;
}

export interface YearTick {
  year: number;
  x: number;
}

export function buildYearXTicks(
  points: IndicatorPoint[],
  minMs: number,
  maxMs: number,
  marginLeft: number,
  plotWidth: number,
): YearTick[] {
  if (points.length === 0) return [];

  const uniqueYears = Array.from(new Set(points.map((pt) => pt.year))).sort(
    (a, b) => a - b,
  );

  if (uniqueYears.length === 1) {
    return [
      {
        year: uniqueYears[0],
        x: marginLeft + plotWidth / 2,
      },
    ];
  }

  const span = maxMs - minMs;
  const candidateTicks: YearTick[] = uniqueYears.map((year, idx) => {
    if (span === 0) {
      return {
        year,
        x: marginLeft + (idx / Math.max(1, uniqueYears.length - 1)) * plotWidth,
      };
    }
    const jan1Ms = Date.UTC(year, 0, 1, 12, 0, 0);
    const clampedMs = Math.min(maxMs, Math.max(minMs, jan1Ms));
    return {
      year,
      x: marginLeft + ((clampedMs - minMs) / span) * plotWidth,
    };
  });

  const minLabelGapPx = 48;
  const maxTicks = Math.max(2, Math.floor(plotWidth / minLabelGapPx));
  const yearStep =
    candidateTicks.length > maxTicks
      ? Math.ceil(candidateTicks.length / maxTicks)
      : 1;

  const selected: YearTick[] = [];
  for (let i = 0; i < candidateTicks.length; i += yearStep) {
    const tick = candidateTicks[i];
    const prev = selected[selected.length - 1];
    if (!prev || tick.x - prev.x >= minLabelGapPx) {
      selected.push(tick);
    }
  }

  const lastCandidate = candidateTicks[candidateTicks.length - 1];
  const lastSelected = selected[selected.length - 1];
  if (
    lastCandidate &&
    lastSelected &&
    lastSelected.year !== lastCandidate.year &&
    lastCandidate.x - lastSelected.x >= minLabelGapPx
  ) {
    selected.push(lastCandidate);
  }

  return selected;
}
