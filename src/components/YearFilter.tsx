import React from 'react';
import { YearRange } from '../types/series';

interface YearFilterProps {
  years: number[];
  yearRange: YearRange;
  onChange: (range: YearRange) => void;
}

export const YearFilter: React.FC<YearFilterProps> = ({
  years,
  yearRange,
  onChange,
}) => {
  if (years.length === 0) {
    return null;
  }

  const minYear = years[0];
  const maxYear = years[years.length - 1];
  const isFullRange = yearRange.from === minYear && yearRange.to === maxYear;

  const handleFromChange = (nextFrom: number) => {
    onChange({
      from: nextFrom,
      to: nextFrom > yearRange.to ? nextFrom : yearRange.to,
    });
  };

  const handleToChange = (nextTo: number) => {
    onChange({
      from: nextTo < yearRange.from ? nextTo : yearRange.from,
      to: nextTo,
    });
  };

  const handleReset = () => {
    onChange({ from: minYear, to: maxYear });
  };

  return (
    <div
      className="flex flex-wrap items-center gap-3"
      role="group"
      aria-label="Wspólny filtr zakresu lat"
    >
      <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        Zakres lat:
      </span>

      {/* Wybór zakresu Od – Do */}
      <div className="inline-flex items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <span>Od</span>
          <select
            aria-label="Rok początkowy"
            value={yearRange.from}
            onChange={(e) => handleFromChange(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs font-medium font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>

        <span className="text-slate-400 text-xs" aria-hidden="true">
          –
        </span>

        <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <span>Do</span>
          <select
            aria-label="Rok końcowy"
            value={yearRange.to}
            onChange={(e) => handleToChange(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs font-medium font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Szybki reset do całego zakresu i podgląd lat w zakresie */}
      {years.length <= 10 ? (
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
          <button
            type="button"
            onClick={handleReset}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
              isFullRange
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Wszystkie lata
          </button>
          {years.map((year) => {
            const isInRange =
              !isFullRange && year >= yearRange.from && year <= yearRange.to;
            return (
              <button
                key={year}
                type="button"
                title={`Wybierz tylko rok ${year}`}
                onClick={() => onChange({ from: year, to: year })}
                className={`px-2.5 py-1.5 text-xs font-medium font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                  isInRange
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {year}
              </button>
            );
          })}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleReset}
          disabled={isFullRange}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
            isFullRange
              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer'
          }`}
        >
          Wszystkie lata ({minYear}–{maxYear})
        </button>
      )}
    </div>
  );
};
