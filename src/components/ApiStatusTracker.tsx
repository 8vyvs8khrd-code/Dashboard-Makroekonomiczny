import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

export type ApiConnectionStatus = 'connecting' | 'connected' | 'error';

interface ApiStatusTrackerProps {
  status: ApiConnectionStatus;
  lastUpdatedAt: Date | null;
  activeSource: 'api' | 'file';
  isRefreshing: boolean;
  onRefresh: () => void;
}

const dateTimeFormatter = new Intl.DateTimeFormat('pl-PL', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export const ApiStatusTracker: React.FC<ApiStatusTrackerProps> = ({
  status,
  lastUpdatedAt,
  activeSource,
  isRefreshing,
  onRefresh,
}) => {
  const formattedTimestamp = lastUpdatedAt
    ? dateTimeFormatter.format(lastUpdatedAt)
    : 'brak danych';

  return (
    <section
      aria-label="Status połączenia z API"
      className="bg-white border border-slate-200 rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        {status === 'connected' && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            API połączone
          </span>
        )}

        {status === 'connecting' && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
            <RefreshCw className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
            Łączenie z API...
          </span>
        )}

        {status === 'error' && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            Błąd połączenia z API
          </span>
        )}

        <span className="text-slate-300" aria-hidden="true">
          ·
        </span>

        <span className="text-slate-600">
          Ostatnia aktualizacja:{' '}
          <span className="font-mono tabular-nums text-slate-900 font-medium">
            {formattedTimestamp}
          </span>
        </span>

        {activeSource === 'file' && (
          <>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500">
              Aktywny widok: plik lokalny
            </span>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 hover:text-slate-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
      >
        <RefreshCw
          className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
        />
        Odśwież
      </button>
    </section>
  );
};
