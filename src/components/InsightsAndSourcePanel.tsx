import React, { useMemo } from 'react';
import { WORLD_BANK_ENDPOINTS } from '../api/worldBankClient';
import {
  calculateYoYChangePp,
  filterSeriesByYearRange,
  formatNumericValue,
  formatSignedPpValue,
} from '../charts/chartUtils';
import { ImportedDataset, IndicatorSeries, YearRange } from '../types/series';

interface InsightsAndSourcePanelProps {
  dataset: ImportedDataset;
  displayedSeries: IndicatorSeries[];
  yearRange: YearRange | null;
}

export const InsightsAndSourcePanel: React.FC<InsightsAndSourcePanelProps> = ({
  dataset,
  displayedSeries,
  yearRange,
}) => {
  const interpretations = useMemo(() => {
    return displayedSeries.map((series) => {
      const filtered = filterSeriesByYearRange(series, yearRange);
      const validPoints = filtered.filter(
        (pt): pt is typeof pt & { value: number } => pt.value !== null,
      );
      const missingYears = filtered
        .filter((pt) => pt.value === null)
        .map((pt) => pt.year);
      const yoy = calculateYoYChangePp(series, yearRange);

      if (validPoints.length === 0) {
        return {
          indicator: series.indicator,
          summary: `Brak ważnych odczytów liczbowych w wybranym zakresie lat${yearRange ? ` (${yearRange.from}–${yearRange.to})` : ''}.`,
        };
      }

      const first = validPoints[0];
      const last = validPoints[validPoints.length - 1];
      const minPt = validPoints.reduce((acc, cur) =>
        cur.value < acc.value ? cur : acc,
      );
      const maxPt = validPoints.reduce((acc, cur) =>
        cur.value > acc.value ? cur : acc,
      );

      const unitSuffix = series.unit ? ` ${series.unit}` : '';
      const periodDelta = last.value - first.value;

      let trendText: string;
      if (validPoints.length === 1) {
        trendText = `Dla roku ${first.year} odnotowano wartość ${formatNumericValue(first.value)}${unitSuffix}.`;
      } else {
        const direction =
          Math.abs(periodDelta) < 0.0005
            ? 'utrzymał się na tym samym poziomie'
            : periodDelta > 0
              ? `wzrósł o ${formatNumericValue(periodDelta)} pp`
              : `spadł o ${formatNumericValue(Math.abs(periodDelta))} pp`;
        trendText = `W latach ${first.year}–${last.year} poziom ${direction} (z ${formatNumericValue(first.value)}${unitSuffix} do ${formatNumericValue(last.value)}${unitSuffix}), osiągając minimum ${formatNumericValue(minPt.value)}${unitSuffix} w ${minPt.year} r. oraz maksimum ${formatNumericValue(maxPt.value)}${unitSuffix} w ${maxPt.year} r.`;
      }

      const yoyText =
        yoy.deltaPp !== null && yoy.currentYear !== null && yoy.previousYear !== null
          ? ` Zmiana r/r (${yoy.currentYear} vs ${yoy.previousYear}) wyniosła ${formatSignedPpValue(yoy.deltaPp)}.`
          : yoy.reasonIfMissing
            ? ` ${yoy.reasonIfMissing}`
            : '';

      const missingText =
        missingYears.length > 0
          ? ` Brak danych dla ${missingYears.length === 1 ? 'roku' : 'lat'}: ${missingYears.join(', ')}.`
          : '';

      return {
        indicator: series.indicator,
        summary: `${trendText}${yoyText}${missingText}`,
      };
    });
  }, [displayedSeries, yearRange]);

  return (
    <section
      aria-label="Interpretacja wyników i źródło danych"
      className="grid grid-cols-1 lg:grid-cols-2 gap-6"
    >
      {/* Krótka interpretacja wyników */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Krótka interpretacja wyników
        </h2>
        <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {interpretations.map((item) => (
            <div key={item.indicator} className="space-y-0.5">
              <p className="font-medium text-slate-900">{item.indicator}</p>
              <p>{item.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Źródło danych pod wykresami */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Źródło danych
        </h2>

        {dataset.sourceKind === 'api' ? (
          <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
            <p>
              <span className="font-medium text-slate-900">
                Bank Światowy (World Bank Data360 API, baza WDI)
              </span>{' '}
              · Kraj: Polska (<span className="font-mono">POL</span>) · Zakres
              źródłowy: <span className="font-mono tabular-nums">2015–2025</span>
            </p>
            <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-xs">
              {WORLD_BANK_ENDPOINTS.map((ep) => {
                const matchedSeries = dataset.seriesList.find(
                  (s) => s.indicatorCode === ep.code,
                );
                return (
                  <li
                    key={ep.code}
                    className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
                  >
                    <span className="font-medium text-slate-800">
                      {ep.label}:
                    </span>
                    <code className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                      {ep.code}
                    </code>
                    {matchedSeries && (
                      <span className="text-slate-500">
                        ({matchedSeries.indicator})
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="space-y-1.5 text-xs sm:text-sm text-slate-600">
            <p>
              Plik lokalny:{' '}
              <span className="font-medium text-slate-900">
                {dataset.fileName}
              </span>
            </p>
            <p className="text-xs text-slate-500">
              Format: {dataset.fileFormat.toUpperCase()}
              {dataset.sheetName ? ` · Pierwszy arkusz: ${dataset.sheetName}` : ''}
              {dataset.csvDelimiter
                ? ` · Separator: ${dataset.csvDelimiter === ';' ? 'średnik (;)' : 'przecinek (,)'}`
                : ''}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
