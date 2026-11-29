import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  FileSpreadsheet,
  Info,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { fetchWorldBankDataset, WorldBankApiError } from './api/worldBankClient';
import { filterSeriesByYearRange } from './charts/chartUtils';
import { LineIndicatorChart } from './charts/LineIndicatorChart';
import {
  ApiConnectionStatus,
  ApiStatusTracker,
} from './components/ApiStatusTracker';
import { DataPreviewTable } from './components/DataPreviewTable';
import { InsightsAndSourcePanel } from './components/InsightsAndSourcePanel';
import { YearFilter } from './components/YearFilter';
import { importIndicatorFile } from './import/fileImporter';
import { FileImportError, ImportedDataset, YearRange } from './types/series';

interface UiErrorState {
  message: string;
  details?: string;
  source: 'api' | 'file';
}

const CHART_PALETTE = [
  { lineColor: '#2563EB', accentBgClass: 'bg-blue-600' },
  { lineColor: '#0F766E', accentBgClass: 'bg-teal-700' },
] as const;

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const apiAbortRef = useRef<AbortController | null>(null);

  const [dataset, setDataset] = useState<ImportedDataset | null>(null);
  const [yearRange, setYearRange] = useState<YearRange | null>(null);
  const [selectedIndicators, setSelectedIndicators] = useState<
    [string, string] | null
  >(null);
  const [chartLayout, setChartLayout] = useState<'grid' | 'stacked'>('grid');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingSource, setLoadingSource] = useState<'api' | 'file'>('api');
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>('connecting');
  const [lastApiUpdatedAt, setLastApiUpdatedAt] = useState<Date | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorState, setErrorState] = useState<UiErrorState | null>(null);

  const applyImportedDataset = useCallback((imported: ImportedDataset) => {
    setDataset(imported);
    if (imported.years.length > 0) {
      setYearRange({
        from: imported.years[0],
        to: imported.years[imported.years.length - 1],
      });
    } else {
      setYearRange(null);
    }

    if (imported.allIndicators.length >= 2) {
      setSelectedIndicators([
        imported.allIndicators[0],
        imported.allIndicators[1],
      ]);
    } else {
      setSelectedIndicators(null);
    }
  }, []);

  const loadFromApi = useCallback(async () => {
    apiAbortRef.current?.abort();
    const controller = new AbortController();
    apiAbortRef.current = controller;

    setLoadingSource('api');
    setApiStatus('connecting');
    setIsLoading(true);
    setErrorState(null);

    try {
      const imported = await fetchWorldBankDataset(controller.signal);
      if (controller.signal.aborted) return;
      applyImportedDataset(imported);
      setApiStatus('connected');
      setLastApiUpdatedAt(new Date());
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setApiStatus('error');
      setDataset(null);
      setYearRange(null);
      setSelectedIndicators(null);

      if (err instanceof WorldBankApiError) {
        setErrorState({
          message: err.message,
          details: err.details,
          source: 'api',
        });
      } else {
        setErrorState({
          message: 'Nie udało się połączyć z publicznym API Banku Światowego.',
          details:
            err instanceof Error
              ? err.message
              : 'Sprawdź połączenie sieciowe i spróbuj ponownie.',
          source: 'api',
        });
      }
    } finally {
      if (apiAbortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [applyImportedDataset]);

  useEffect(() => {
    void loadFromApi();
    return () => {
      apiAbortRef.current?.abort();
    };
  }, [loadFromApi]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const processFile = async (file: File) => {
    apiAbortRef.current?.abort();
    setApiStatus((prev) =>
      prev === 'connecting' ? (lastApiUpdatedAt ? 'connected' : 'error') : prev,
    );
    setLoadingSource('file');
    setIsLoading(true);
    setErrorState(null);

    try {
      const imported = await importIndicatorFile(file);
      applyImportedDataset(imported);
    } catch (err) {
      setDataset(null);
      setYearRange(null);
      setSelectedIndicators(null);

      if (err instanceof FileImportError) {
        setErrorState({
          message: err.message,
          details: err.details,
          source: 'file',
        });
      } else {
        setErrorState({
          message: 'Wystąpił nieoczekiwany błąd podczas odczytu pliku.',
          details:
            err instanceof Error
              ? err.message
              : 'Sprawdź format pliku i spróbuj ponownie.',
          source: 'file',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const displayedSeries = useMemo(() => {
    if (!dataset) return [];
    if (dataset.seriesList.length <= 2) {
      return dataset.seriesList;
    }
    if (!selectedIndicators) {
      return dataset.seriesList.slice(0, 2);
    }
    const first = dataset.seriesList.find(
      (s) => s.indicator === selectedIndicators[0],
    );
    const second = dataset.seriesList.find(
      (s) => s.indicator === selectedIndicators[1],
    );
    return [first, second].filter(
      (s): s is NonNullable<typeof s> => s !== undefined,
    );
  }, [dataset, selectedIndicators]);

  const isEmptySelectedRange = useMemo(() => {
    if (!dataset || dataset.totalRows === 0 || displayedSeries.length === 0) {
      return false;
    }
    return displayedSeries.every((series) => {
      const pts = filterSeriesByYearRange(series, yearRange);
      return pts.every((pt) => pt.value === null);
    });
  }, [dataset, displayedSeries, yearRange]);

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xls,.xlsx"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Wybierz plik CSV, XLS lub XLSX"
      />

      {/* Górny pasek aplikacji */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Makroekonomiczny Dashboard
          </span>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Upload className="w-4 h-4" />
              Wybierz plik
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <ApiStatusTracker
          status={apiStatus}
          lastUpdatedAt={lastApiUpdatedAt}
          activeSource={dataset && dataset.fileFormat !== 'api' ? 'file' : 'api'}
          isRefreshing={isLoading && loadingSource === 'api'}
          onRefresh={() => void loadFromApi()}
        />
        {/* Nakładka przeciągania pliku */}
        {isDragging && (
          <div className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[1px] flex items-center justify-center p-6 pointer-events-none">
            <div className="bg-white border-2 border-dashed border-blue-600 rounded-2xl px-8 py-10 text-center shadow-lg max-w-md">
              <Upload className="w-8 h-8 text-blue-600 mx-auto" />
              <p className="mt-3 text-base font-semibold text-slate-900">
                Upuść plik CSV, XLS lub XLSX
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Plik zostanie przetworzony lokalnie w przeglądarce.
              </p>
            </div>
          </div>
        )}

        {/* Stan ładowania (szkielet o geometrii docelowej) */}
        {isLoading && (
          <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
            <section className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {loadingSource === 'api'
                      ? 'Pobieranie danych makroekonomicznych z API Banku Światowego...'
                      : 'Wczytywanie lokalnego pliku...'}
                  </p>
                  <div className="h-3.5 w-64 bg-slate-100 rounded animate-pulse" />
                </div>
                <div className="h-8 w-44 bg-slate-100 rounded-lg animate-pulse" />
              </div>
              <div className="border-t border-slate-100 pt-3.5 flex items-center gap-3">
                <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-8 w-72 bg-slate-100 rounded-lg animate-pulse hidden sm:block" />
              </div>
            </section>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {[0, 1].map((idx) => (
                <section
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
                >
                  <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3.5">
                    <div className="space-y-2">
                      <div className="h-5 w-56 bg-slate-100 rounded animate-pulse" />
                      <div className="h-3.5 w-44 bg-slate-100 rounded animate-pulse" />
                    </div>
                    <div className="h-4 w-36 bg-slate-100 rounded animate-pulse" />
                  </div>
                  <div className="h-[340px] bg-slate-50 border border-slate-100 rounded-lg animate-pulse" />
                </section>
              ))}
            </div>
          </div>
        )}

        {/* Stan błędu połączenia lub importu */}
        {!isLoading && errorState && (
          <div
            role="alert"
            className="bg-white border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-start gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-base font-semibold text-slate-900">
                {errorState.message}
              </h1>
              {errorState.details && (
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {errorState.details}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {errorState.source === 'api' && (
                  <button
                    type="button"
                    onClick={() => void loadFromApi()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Spróbuj ponownie
                  </button>
                )}

                <button
                  type="button"
                  onClick={openFilePicker}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    errorState.source === 'file'
                      ? 'text-white bg-blue-600 hover:bg-blue-700 font-semibold'
                      : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  {errorState.source === 'file'
                    ? 'Wybierz inny plik'
                    : 'Wybierz plik lokalny'}
                </button>

                {errorState.source === 'file' && (
                  <button
                    type="button"
                    onClick={() => void loadFromApi()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Wczytaj dane z API
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stan braku danych (pusta odpowiedź API lub brak obserwacji) */}
        {!isLoading && !errorState && dataset && dataset.totalRows === 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6" />
            </div>

            <h1 className="mt-5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 max-w-xl text-balance">
              Brak danych dla wybranych wskaźników
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 max-w-xl leading-relaxed">
              Publiczne API Banku Światowego nie zwróciło obserwacji dla
              wskaźników inflacji i bezrobocia w latach 2015–2025. Możesz
              spróbować ponownie albo wczytać własny plik CSV, XLS lub XLSX.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadFromApi()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
                Spróbuj ponownie
              </button>

              <button
                type="button"
                onClick={openFilePicker}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" />
                Wybierz plik
              </button>
            </div>
          </section>
        )}

        {/* Załadowane dane i wykresy */}
        {!isLoading && !errorState && dataset && dataset.totalRows > 0 && (
          <>
            {/* Pasek informacji o źródle i wspólny filtr zakresu lat */}
            <section className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-base font-semibold text-slate-900 truncate">
                    {dataset.fileName}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    {dataset.sourceKind === 'api' ? (
                      <>
                        <span>Źródło: Publiczne API Banku Światowego</span>
                        <span aria-hidden="true">·</span>
                        <span>Kraj: POL</span>
                      </>
                    ) : (
                      <>
                        <span>Format: {dataset.fileFormat.toUpperCase()}</span>
                        {dataset.sheetName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Pierwszy arkusz: {dataset.sheetName}</span>
                          </>
                        )}
                        {dataset.csvDelimiter && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Separator:{' '}
                              {dataset.csvDelimiter === ';'
                                ? 'średnik (;)'
                                : 'przecinek (,)'}
                            </span>
                          </>
                        )}
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Obserwacje: {dataset.totalRows}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Braki danych: {dataset.missingValuesCount}
                    </span>
                  </div>
                </div>

                {/* Przełącznik układu wykresów */}
                {displayedSeries.length > 1 && (
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 shrink-0"
                    role="group"
                    aria-label="Układ wykresów"
                  >
                    <button
                      type="button"
                      onClick={() => setChartLayout('grid')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        chartLayout === 'grid'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Obok siebie
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartLayout('stacked')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        chartLayout === 'stacked'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pełna szerokość
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3.5 flex flex-wrap items-center justify-between gap-4">
                {yearRange && (
                  <YearFilter
                    years={dataset.years}
                    yearRange={yearRange}
                    onChange={setYearRange}
                  />
                )}

                {dataset.allIndicators.length > 2 && selectedIndicators && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-600 font-medium">
                      Porównywane wskaźniki:
                    </span>
                    <select
                      aria-label="Pierwszy wskaźnik"
                      value={selectedIndicators[0]}
                      onChange={(e) =>
                        setSelectedIndicators([
                          e.target.value,
                          selectedIndicators[1],
                        ])
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                    >
                      {dataset.allIndicators.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <span className="text-slate-400">oraz</span>
                    <select
                      aria-label="Drugi wskaźnik"
                      value={selectedIndicators[1]}
                      onChange={(e) =>
                        setSelectedIndicators([
                          selectedIndicators[0],
                          e.target.value,
                        ])
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                    >
                      {dataset.allIndicators.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </section>

            {/* Informacja, jeśli liczba wskaźników != 2 lub pominięto wiersze */}
            {(dataset.allIndicators.length === 1 ||
              dataset.allIndicators.length > 2 ||
              dataset.skippedRowsCount > 0) && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-slate-600">
                <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  {dataset.allIndicators.length === 1 && (
                    <p>
                      W zestawie danych znaleziono 1 wskaźnik („
                      {dataset.allIndicators[0]}”).
                    </p>
                  )}
                  {dataset.allIndicators.length > 2 && (
                    <p>
                      W zestawie danych znaleziono {dataset.allIndicators.length}{' '}
                      wskaźniki. Wyświetlane są dwa wybrane powyżej.
                    </p>
                  )}
                  {dataset.skippedRowsCount > 0 && (
                    <p className="tabular-nums">
                      Pominięto {dataset.skippedRowsCount}{' '}
                      {dataset.skippedRowsCount === 1
                        ? 'wiersz'
                        : dataset.skippedRowsCount < 5
                          ? 'wiersze'
                          : 'wierszy'}{' '}
                      z niepoprawną datą lub pustą nazwą wskaźnika.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Osobny komunikat dla pustego zakresu lat */}
            {isEmptySelectedRange && yearRange && (
              <div
                role="status"
                className="bg-white border border-amber-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Pusty zakres lat:
                    </span>{' '}
                    w przedziale{' '}
                    <span className="font-mono tabular-nums">
                      {yearRange.from}–{yearRange.to}
                    </span>{' '}
                    brak danych liczbowych dla prezentowanych wskaźników.
                  </div>
                </div>
                {dataset.years.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setYearRange({
                        from: dataset.years[0],
                        to: dataset.years[dataset.years.length - 1],
                      })
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Przywróć wszystkie lata
                  </button>
                )}
              </div>
            )}

            {/* Dwa wykresy liniowe (po jednym dla każdego wskaźnika) */}
            <div
              className={`grid gap-6 ${
                chartLayout === 'grid' && displayedSeries.length > 1
                  ? 'grid-cols-1 xl:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {displayedSeries.map((series, idx) => {
                const palette = CHART_PALETTE[idx % CHART_PALETTE.length];
                return (
                  <LineIndicatorChart
                    key={series.indicator}
                    series={series}
                    yearRange={yearRange}
                    lineColor={palette.lineColor}
                    accentBgClass={palette.accentBgClass}
                  />
                );
              })}
            </div>

            {/* Źródło danych i krótka interpretacja wyników pod wykresami */}
            <InsightsAndSourcePanel
              dataset={dataset}
              displayedSeries={displayedSeries}
              yearRange={yearRange}
            />

            {/* Tabela weryfikacyjna posortowanych danych */}
            <DataPreviewTable
              displayedSeries={displayedSeries}
              yearRange={yearRange}
            />
          </>
        )}
      </main>
    </div>
  );
}
