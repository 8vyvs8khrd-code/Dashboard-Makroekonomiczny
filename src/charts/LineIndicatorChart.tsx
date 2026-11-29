import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IndicatorPoint, IndicatorSeries, YearRange } from '../types/series';
import {
  buildLineSegments,
  buildYearXTicks,
  calculateYoYChangePp,
  computeNiceYScale,
  filterSeriesByYearRange,
  formatNumericValue,
  formatSignedPpValue,
  formatYAxisLabel,
} from './chartUtils';

interface LineIndicatorChartProps {
  series: IndicatorSeries;
  yearRange: YearRange | null;
  lineColor: string;
  accentBgClass: string;
}

const CHART_HEIGHT = 340;
const MARGIN = {
  top: 20,
  right: 24,
  bottom: 58,
  left: 70,
};

export const LineIndicatorChart: React.FC<LineIndicatorChartProps> = ({
  series,
  yearRange,
  lineColor,
  accentBgClass,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(600);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const nextWidth = element.clientWidth;
      if (nextWidth > 0) {
        setContainerWidth(nextWidth);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const filteredPoints = useMemo(
    () => filterSeriesByYearRange(series, yearRange),
    [series, yearRange],
  );

  // Reset hover state when filter or series changes
  useEffect(() => {
    setHoveredIndex(null);
  }, [series, yearRange]);

  const numericValues = useMemo(
    () =>
      filteredPoints
        .map((pt) => pt.value)
        .filter((val): val is number => val !== null),
    [filteredPoints],
  );

  const missingCount = filteredPoints.length - numericValues.length;

  const stats = useMemo(() => {
    if (numericValues.length === 0) {
      return null;
    }
    const min = Math.min(...numericValues);
    const max = Math.max(...numericValues);
    const lastNumeric = [...filteredPoints]
      .reverse()
      .find((pt) => pt.value !== null)?.value;
    return {
      min,
      max,
      last: lastNumeric ?? null,
    };
  }, [filteredPoints, numericValues]);

  const yoy = useMemo(
    () => calculateYoYChangePp(series, yearRange),
    [series, yearRange],
  );

  const plotWidth = Math.max(200, containerWidth - MARGIN.left - MARGIN.right);
  const plotHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;

  const yScale = useMemo(
    () => computeNiceYScale(numericValues),
    [numericValues],
  );

  const timeBounds = useMemo(() => {
    if (filteredPoints.length === 0) {
      return { minMs: 0, maxMs: 1 };
    }
    const minMs = filteredPoints[0].dateMs;
    const maxMs = filteredPoints[filteredPoints.length - 1].dateMs;
    return { minMs, maxMs };
  }, [filteredPoints]);

  const getX = (point: IndicatorPoint, index: number): number => {
    if (filteredPoints.length <= 1) {
      return MARGIN.left + plotWidth / 2;
    }
    const span = timeBounds.maxMs - timeBounds.minMs;
    if (span === 0) {
      return (
        MARGIN.left +
        (index / Math.max(1, filteredPoints.length - 1)) * plotWidth
      );
    }
    return MARGIN.left + ((point.dateMs - timeBounds.minMs) / span) * plotWidth;
  };

  const getY = (value: number): number => {
    const span = yScale.max - yScale.min || 1;
    const ratio = (value - yScale.min) / span;
    return MARGIN.top + plotHeight - ratio * plotHeight;
  };

  const segments = useMemo(
    () => buildLineSegments(filteredPoints, getX, getY),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredPoints, plotWidth, plotHeight, yScale, timeBounds],
  );

  const xYearTicks = useMemo(
    () =>
      buildYearXTicks(
        filteredPoints,
        timeBounds.minMs,
        timeBounds.maxMs,
        MARGIN.left,
        plotWidth,
      ),
    [filteredPoints, timeBounds, plotWidth],
  );

  const unitLabel = series.unit ? series.unit : 'bez jednostki';
  const yAxisTitle = formatYAxisLabel(series.unit);

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (filteredPoints.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;

    let nearestIdx = 0;
    let nearestDist = Infinity;

    filteredPoints.forEach((pt, idx) => {
      const px = getX(pt, idx);
      const dist = Math.abs(px - mouseX);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = idx;
      }
    });

    setHoveredIndex(nearestIdx);
  };

  const hoveredPoint =
    hoveredIndex !== null ? filteredPoints[hoveredIndex] ?? null : null;
  const hoveredX =
    hoveredIndex !== null && hoveredPoint
      ? getX(hoveredPoint, hoveredIndex)
      : null;
  const hoveredY =
    hoveredPoint && hoveredPoint.value !== null
      ? getY(hoveredPoint.value)
      : null;

  return (
    <section
      aria-label={`Wykres wskaźnika ${series.indicator}`}
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      {/* Nagłówek karty wykresu: czysty tekst bez dekoracyjnych pigułek */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-slate-100 pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-block w-3 h-0.5 shrink-0 rounded-full ${accentBgClass}`}
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-slate-900 truncate">
              {series.indicator}
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>Jednostka: {unitLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Rekordy: {filteredPoints.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Braki danych: {missingCount}
            </span>
          </div>
        </div>

        {stats ? (
          <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums font-mono">
            <span>
              Min:{' '}
              <strong className="font-semibold text-slate-900">
                {formatNumericValue(stats.min)}
              </strong>
            </span>
            <span>
              Maks:{' '}
              <strong className="font-semibold text-slate-900">
                {formatNumericValue(stats.max)}
              </strong>
            </span>
            {stats.last !== null && (
              <span>
                Ostatnia:{' '}
                <strong className="font-semibold text-slate-900">
                  {formatNumericValue(stats.last)}
                </strong>
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-500">Brak wartości liczbowych</div>
        )}
      </div>

      {/* Obszar wykresu SVG */}
      <div ref={containerRef} className="relative w-full select-none">
        {filteredPoints.length === 0 ? (
          <div className="h-[340px] flex flex-col items-center justify-center text-center px-4 bg-slate-50/60 border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">
              Pusty zakres lat
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Wskaźnik „{series.indicator}” nie posiada wpisów w wybranym zakresie lat.
            </p>
          </div>
        ) : numericValues.length === 0 ? (
          <div className="h-[340px] flex flex-col items-center justify-center text-center px-4 bg-slate-50/60 border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-700">
              Pusty zakres lat — brak danych liczbowych
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Liczba pustych rekordów w wybranym okresie: {filteredPoints.length}
            </p>
          </div>
        ) : (
          <div className="relative">
            <svg
              width={containerWidth}
              height={CHART_HEIGHT}
              viewBox={`0 0 ${containerWidth} ${CHART_HEIGHT}`}
              className="block overflow-visible"
              role="img"
              aria-label={`Wykres liniowy dla ${series.indicator}`}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Linie siatki i wartości osi Y */}
              {yScale.ticks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={MARGIN.left}
                      y1={y}
                      x2={MARGIN.left + plotWidth}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                      strokeWidth={1}
                    />
                    <text
                      x={MARGIN.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 font-mono text-[11px]"
                    >
                      {formatNumericValue(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Osie X i Y */}
              <line
                x1={MARGIN.left}
                y1={MARGIN.top}
                x2={MARGIN.left}
                y2={MARGIN.top + plotHeight}
                stroke="#CBD5E1"
                strokeWidth={1}
              />
              <line
                x1={MARGIN.left}
                y1={MARGIN.top + plotHeight}
                x2={MARGIN.left + plotWidth}
                y2={MARGIN.top + plotHeight}
                stroke="#CBD5E1"
                strokeWidth={1}
              />

              {/* Znaczniki pustych wartości (brak danych) na osi X */}
              {filteredPoints.map((pt, idx) => {
                if (pt.value !== null) return null;
                const x = getX(pt, idx);
                return (
                  <line
                    key={`gap-${pt.rowNumber}-${idx}`}
                    x1={x}
                    y1={MARGIN.top + plotHeight - 4}
                    x2={x}
                    y2={MARGIN.top + plotHeight + 4}
                    stroke="#94A3B8"
                    strokeWidth={1.5}
                  />
                );
              })}

              {/* Etykiety lat na osi X */}
              {xYearTicks.map((tick) => (
                <g key={`xtick-${tick.year}`}>
                  <line
                    x1={tick.x}
                    y1={MARGIN.top + plotHeight}
                    x2={tick.x}
                    y2={MARGIN.top + plotHeight + 5}
                    stroke="#CBD5E1"
                    strokeWidth={1}
                  />
                  <text
                    x={tick.x}
                    y={MARGIN.top + plotHeight + 20}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[11px]"
                  >
                    {tick.year}
                  </text>
                </g>
              ))}

              {/* Podpis osi Y */}
              <text
                transform={`translate(16, ${MARGIN.top + plotHeight / 2}) rotate(-90)`}
                textAnchor="middle"
                className="fill-slate-600 text-[12px] font-medium"
              >
                {yAxisTitle}
              </text>

              {/* Podpis osi X */}
              <text
                x={MARGIN.left + plotWidth / 2}
                y={CHART_HEIGHT - 10}
                textAnchor="middle"
                className="fill-slate-600 text-[12px] font-medium"
              >
                Rok
              </text>

              {/* Segmenty linii (przerwane przy brakach danych) */}
              {segments.map((segment, segIdx) => {
                if (segment.coords.length === 1) {
                  const pt = segment.coords[0];
                  return (
                    <circle
                      key={`single-${segIdx}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={4}
                      fill={lineColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                }

                const pathD = segment.coords
                  .map(
                    (coord, i) =>
                      `${i === 0 ? 'M' : 'L'} ${coord.x.toFixed(2)} ${coord.y.toFixed(2)}`,
                  )
                  .join(' ');

                return (
                  <path
                    key={`seg-${segIdx}`}
                    d={pathD}
                    fill="none"
                    stroke={lineColor}
                    strokeWidth={2.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}

              {/* Punkty danych przy umiarkowanej liczbie obserwacji */}
              {filteredPoints.length <= 45 &&
                segments.flatMap((segment) =>
                  segment.coords.map((coord) => (
                    <circle
                      key={`pt-${coord.index}`}
                      cx={coord.x}
                      cy={coord.y}
                      r={hoveredIndex === coord.index ? 5 : 3}
                      fill={hoveredIndex === coord.index ? lineColor : '#FFFFFF'}
                      stroke={lineColor}
                      strokeWidth={2}
                    />
                  )),
                )}

              {/* Linia prowadząca i aktywny punkt przy najechaniu myszą */}
              {hoveredX !== null && hoveredPoint && (
                <g>
                  <line
                    x1={hoveredX}
                    y1={MARGIN.top}
                    x2={hoveredX}
                    y2={MARGIN.top + plotHeight}
                    stroke="#94A3B8"
                    strokeDasharray="2 2"
                    strokeWidth={1}
                  />
                  {hoveredY !== null && (
                    <circle
                      cx={hoveredX}
                      cy={hoveredY}
                      r={5.5}
                      fill={lineColor}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  )}
                </g>
              )}

              {/* Przezroczysta warstwa przechwytująca ruch kursora */}
              <rect
                x={MARGIN.left}
                y={MARGIN.top}
                width={plotWidth}
                height={plotHeight}
                fill="transparent"
                className="cursor-crosshair"
              />
            </svg>

            {/* Dymek z dokładnymi danymi (tooltip) */}
            {hoveredPoint && hoveredX !== null && (
              <div
                className="pointer-events-none absolute top-2 z-10 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur-xs text-xs"
                style={{
                  left:
                    hoveredX > MARGIN.left + plotWidth * 0.65
                      ? `${Math.max(8, hoveredX - 178)}px`
                      : `${Math.min(containerWidth - 180, hoveredX + 12)}px`,
                }}
              >
                <div className="font-mono text-slate-500 tabular-nums">
                  {hoveredPoint.year}
                </div>
                <div className="mt-0.5 font-medium text-slate-900">
                  {hoveredPoint.value !== null ? (
                    <span className="font-mono tabular-nums">
                      {formatNumericValue(hoveredPoint.value)}
                      {series.unit ? ` ${series.unit}` : ''}
                    </span>
                  ) : (
                    <span className="italic text-slate-500">Brak danych</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wynik obliczenia po stronie klienta: zmiana rok do roku (pp) + wzór */}
      <div className="border-t border-slate-100 pt-3.5 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="text-xs font-semibold text-slate-900">
            Zmiana rok do roku{' '}
            {yoy.currentYear !== null && yoy.previousYear !== null && (
              <span className="font-mono font-normal text-slate-500 tabular-nums">
                ({yoy.currentYear} vs {yoy.previousYear})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Wzór:{' '}
            <span className="font-mono text-slate-700">
              wartość({yoy.currentYear ?? 'rok bieżący'}) − wartość(
              {yoy.previousYear ?? 'rok poprzedni'}) [pp]
            </span>
          </p>
          {yoy.deltaPp !== null &&
          yoy.currentValue !== null &&
          yoy.previousValue !== null &&
          yoy.currentYear !== null &&
          yoy.previousYear !== null ? (
            <p className="text-xs font-mono text-slate-500 tabular-nums">
              {formatNumericValue(yoy.currentValue)}
              {series.unit ? ` ${series.unit}` : ''} ({yoy.currentYear}) −{' '}
              {formatNumericValue(yoy.previousValue)}
              {series.unit ? ` ${series.unit}` : ''} ({yoy.previousYear})
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              {yoy.reasonIfMissing ??
                'Brak roku poprzedniego lub bieżącego w zakresie.'}
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          {yoy.deltaPp !== null ? (
            <span
              className={`inline-block font-mono text-base font-semibold tabular-nums ${
                yoy.deltaPp > 0
                  ? 'text-slate-900'
                  : yoy.deltaPp < 0
                    ? 'text-slate-900'
                    : 'text-slate-700'
              }`}
            >
              {formatSignedPpValue(yoy.deltaPp)}
            </span>
          ) : (
            <span className="inline-block text-sm font-medium italic text-slate-500">
              Brak wyniku
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
