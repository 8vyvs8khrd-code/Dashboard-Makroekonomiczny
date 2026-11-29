import {
  IndicatorPoint,
  IndicatorSeries,
  YearRange,
  YoYCalculationResult,
} from '../types/series';

export interface YScaleResult {
  min: number;
  max: number;
  ticks: number[];
}

export interface ChartSegment {
  coords: Array<{ x: number; y: number; point: IndicatorPoint; index: number }>;
}

const numberFormatter = new Intl.NumberFormat('pl-PL', {
  maximumFractionDigits: 3,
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

/**
 * Oblicza zmianę rok do roku w punktach procentowych (pp) w aktywnym zakresie lat:
 * wartość(rok bieżący) − wartość(rok poprzedni).
 * Brak roku poprzedniego lub bieżącego (albo wartość null) oznacza brak wyniku, nigdy zero.
 */
export function calculateYoYChangePp(
  series: IndicatorSeries,
  yearRange: YearRange | null,
): YoYCalculationResult {
  const filtered = filterSeriesByYearRange(series, yearRange);

  if (filtered.length === 0) {
    return {
      currentYear: yearRange ? yearRange.to : null,
      previousYear: yearRange ? yearRange.to - 1 : null,
      currentValue: null,
      previousValue: null,
      deltaPp: null,
      reasonIfMissing: 'Brak obserwacji w wybranym zakresie lat.',
    };
  }

  const currentYear = yearRange
    ? yearRange.to
    : filtered[filtered.length - 1].year;
  const previousYear = currentYear - 1;

  // Pobieramy ostatnią obserwację dla bieżącego oraz poprzedniego roku w wybranym zakresie
  const currentObs = [...filtered]
    .reverse()
    .find((pt) => pt.year === currentYear);
  const previousObs = [...filtered]
    .reverse()
    .find((pt) => pt.year === previousYear);

  const currentValue = currentObs ? currentObs.value : null;
  const previousValue = previousObs ? previousObs.value : null;

  if (currentValue === null && previousValue === null) {
    return {
      currentYear,
      previousYear,
      currentValue: null,
      previousValue: null,
      deltaPp: null,
      reasonIfMissing: `Brak danych dla roku ${currentYear} oraz ${previousYear} w wybranym zakresie.`,
    };
  }

  if (currentValue === null) {
    return {
      currentYear,
      previousYear,
      currentValue: null,
      previousValue,
      deltaPp: null,
      reasonIfMissing: `Brak wartości dla roku bieżącego (${currentYear}).`,
    };
  }

  if (previousValue === null) {
    return {
      currentYear,
      previousYear,
      currentValue,
      previousValue: null,
      deltaPp: null,
      reasonIfMissing: `Brak wartości dla roku poprzedniego (${previousYear}) w wybranym zakresie.`,
    };
  }

  const rawDelta = currentValue - previousValue;
  const deltaPp = Math.abs(rawDelta) < 1e-12 ? 0 : rawDelta;

  return {
    currentYear,
    previousYear,
    currentValue,
    previousValue,
    deltaPp,
    reasonIfMissing: null,
  };
}

export function formatSignedPpValue(deltaPp: number): string {
  const formatted = formatNumericValue(deltaPp);
  if (formatted === '0') {
    return '0 pp';
  }
  return deltaPp > 0 ? `+${formatted} pp` : `${formatted} pp`;
}
