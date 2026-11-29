import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Info,
  Upload,
} from 'lucide-react';
import { LineIndicatorChart } from './charts/LineIndicatorChart';
import { DataPreviewTable } from './components/DataPreviewTable';
import { YearFilter } from './components/YearFilter';
import { importIndicatorFile } from './import/fileImporter';
import { createSampleCsvFile, downloadSampleCsv } from './import/sampleData';
import { FileImportError, ImportedDataset, YearRange } from './types/series';

interface UiErrorState {
  message: string;
  details?: string;
}

const CHART_PALETTE = [
  { lineColor: '#2563EB', accentBgClass: 'bg-blue-600' },
  { lineColor: '#0F766E', accentBgClass: 'bg-teal-700' },
] as const;

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dataset, setDataset] = useState<ImportedDataset | null>(null);
  const [yearRange, setYearRange] = useState<YearRange | null>(null);
  const [selectedIndicators, setSelectedIndicators] = useState<
    [string, string] | null
  >(null);
  const [chartLayout, setChartLayout] = useState<'grid' | 'stacked'>('grid');
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorState, setErrorState] = useState<UiErrorState | null>(null);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const processFile = async (file: File) => {
    setIsLoading(true);
    setErrorState(null);

    try {
      const imported = await importIndicatorFile(file);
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
    } catch (err) {
      setDataset(null);
      setYearRange(null);
      setSelectedIndicators(null);
      if (err instanceof FileImportError) {
        setErrorState({
          message: err.message,
          details: err.details,
        });
      } else {
        setErrorState({
          message: 'Wystąpił nieoczekiwany błąd podczas odczytu pliku.',
          details:
            err instanceof Error
              ? err.message
              : 'Sprawdź format pliku i spróbuj ponownie.',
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

  const handleLoadSample = () => {
    const sampleFile = createSampleCsvFile();
    void processFile(sampleFile);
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
            Wizualizacja Wskaźników
          </span>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Upload className="w-4 h-4" />
              Wybierz plik
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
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

        {/* Komunikat błędu */}
        {errorState && (
          <div
            role="alert"
            className="bg-white border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-start gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-slate-900">
                {errorState.message}
              </h2>
              {errorState.details && (
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {errorState.details}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Wybierz inny plik
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Załaduj przykładowy CSV
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stan pusty (przed wgraniem pliku) */}
        {!dataset && !errorState && (
          <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6" />
            </div>

            <h1 className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-xl text-balance">
              Wczytaj plik CSV lub Excel i porównaj dwa wskaźniki w czasie
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Dane są odczytywane lokalnie w Twojej przeglądarce — żaden plik
              nie jest wysyłany na serwer. Wybierz plik z dysku lub upuść go w
              tym oknie.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openFilePicker}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Upload className="w-4 h-4" />
                Wybierz plik
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Załaduj przykładowe dane
              </button>

              <button
                type="button"
                onClick={downloadSampleCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Pobierz wzór CSV
              </button>
            </div>

            <div className="mt-10 w-full max-w-3xl border-t border-slate-100 pt-7 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
              <div>
                <h2 className="text-xs font-semibold text-slate-900">
                  Obsługiwane formaty
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  CSV (separator przecinek lub średnik) oraz XLS / XLSX (zawsze
                  odczytywany pierwszy arkusz).
                </p>
              </div>
              <div>
                <h2 className="text-xs font-semibold text-slate-900">
                  Wymagane nagłówki
                </h2>
                <p className="mt-1 text-xs text-slate-500 font-mono leading-relaxed">
                  data, wskaznik, wartosc, jednostka
                </p>
              </div>
              <div>
                <h2 className="text-xs font-semibold text-slate-900">
                  Braki danych i kolejność
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Wiersze są sortowane rosnąco po dacie, a puste wartości
                  pozostają widoczną przerwą na wykresie.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Załadowane dane i wykresy */}
        {dataset && (
          <>
            {/* Pasek informacji o pliku i wspólny filtr lat */}
            <section className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-base font-semibold text-slate-900 truncate">
                    {dataset.fileName}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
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
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Wiersze: {dataset.totalRows}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Braki wartości: {dataset.missingValuesCount}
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

            {/* Informacja, jeśli w pliku jest inna liczba wskaźników niż 2 lub pominięto wiersze */}
            {(dataset.allIndicators.length === 1 ||
              dataset.allIndicators.length > 2 ||
              dataset.skippedRowsCount > 0) && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-slate-600">
                <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  {dataset.allIndicators.length === 1 && (
                    <p>
                      W pliku znaleziono 1 wskaźnik („
                      {dataset.allIndicators[0]}”). Aby narysować dwa wykresy,
                      dodaj drugi wskaźnik w kolumnie „wskaznik”.
                    </p>
                  )}
                  {dataset.allIndicators.length > 2 && (
                    <p>
                      W pliku znaleziono {dataset.allIndicators.length}{' '}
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
