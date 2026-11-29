import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { IndicatorSeries, YearRange } from '../types/series';
import { formatNumericValue } from '../charts/chartUtils';

interface DataPreviewTableProps {
  displayedSeries: IndicatorSeries[];
  yearRange: YearRange | null;
}

export const DataPreviewTable: React.FC<DataPreviewTableProps> = ({
  displayedSeries,
  yearRange,
}) => {
  const [expanded, setExpanded] = useState(false);

  const rows = useMemo(() => {
    const merged = displayedSeries.flatMap((series) =>
      series.points.filter((pt) =>
        yearRange
          ? pt.year >= yearRange.from && pt.year <= yearRange.to
          : true,
      ),
    );
    return merged.sort(
      (a, b) => a.dateMs - b.dateMs || a.indicator.localeCompare(b.indicator, 'pl'),
    );
  }, [displayedSeries, yearRange]);

  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-slate-900">
            Podgląd uporządkowanych danych
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            · {rows.length} {rows.length === 1 ? 'wiersz' : rows.length < 5 ? 'wiersze' : 'wierszy'}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          {expanded ? 'Zwiń tabelę' : 'Pokaż tabelę'}
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 max-h-96 overflow-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-xs font-medium text-slate-600">
              <tr>
                <th className="py-2.5 px-5">Data</th>
                <th className="py-2.5 px-5">Wskaźnik</th>
                <th className="py-2.5 px-5 text-right">Wartość</th>
                <th className="py-2.5 px-5">Jednostka</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((pt, idx) => (
                <tr
                  key={`${pt.rowNumber}-${pt.indicator}-${idx}`}
                  className="hover:bg-slate-50/70 transition-colors h-10"
                >
                  <td className="py-2 px-5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {pt.dateIso}
                  </td>
                  <td className="py-2 px-5 text-slate-900 font-medium">
                    {pt.indicator}
                  </td>
                  <td className="py-2 px-5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    {pt.value !== null ? (
                      <span className="text-slate-900">
                        {formatNumericValue(pt.value)}
                      </span>
                    ) : (
                      <span className="italic text-slate-400">Brak danych</span>
                    )}
                  </td>
                  <td className="py-2 px-5 text-xs text-slate-600">
                    {pt.unit || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
