import {
  ImportedDataset,
  IndicatorPoint,
  IndicatorSeries,
  PrototypeRecord,
} from '../types/series';

export const WORLD_BANK_ENDPOINTS = [
  {
    key: 'inflation',
    code: 'FP.CPI.TOTL.ZG',
    label: 'Inflacja',
    name: 'Inflation, consumer prices (annual %)',
    url: 'https://data360api.worldbank.org/data360/data?DATABASE_ID=WB_WDI&INDICATOR=WB_WDI_FP_CPI_TOTL_ZG&REF_AREA=POL&timePeriodFrom=2015&timePeriodTo=2025&skip=0',
  },
  {
    key: 'unemployment',
    code: 'SL.UEM.TOTL.ZS',
    label: 'Bezrobocie',
    name: 'Unemployment, total (% of total labor force) (modeled ILO estimate)',
    url: 'https://data360api.worldbank.org/data360/data?DATABASE_ID=WB_WDI&INDICATOR=WB_WDI_SL_UEM_TOTL_ZS&REF_AREA=POL&timePeriodFrom=2015&timePeriodTo=2025&skip=0',
  },
] as const;

interface WorldBankObservation {
  TIME_PERIOD?: string | number | null;
  OBS_VALUE?: string | number | null;
}

interface WorldBankData360Response {
  count?: number;
  value?: unknown;
}

export class WorldBankApiError extends Error {
  public readonly details?: string;

  constructor(message: string, details?: string) {
    super(message);
    this.name = 'WorldBankApiError';
    this.details = details;
  }
}

/**
 * Przekształca odpowiedź World Bank Data360 API ({ count, value: [...] })
 * na kanoniczne rekordy prototypu: data, wskaznik, wartosc, jednostka.
 */
export function transformWorldBankResponse(
  payload: unknown,
  indicatorName: string,
): PrototypeRecord[] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new WorldBankApiError(
      'Otrzymano nieprawidłową strukturę odpowiedzi z API Banku Światowego.',
      'Oczekiwano obiektu zawierającego listę obserwacji w polu value.',
    );
  }

  const rawObservations = (payload as WorldBankData360Response).value;
  if (rawObservations === null || rawObservations === undefined) {
    return [];
  }

  if (!Array.isArray(rawObservations)) {
    throw new WorldBankApiError(
      'Otrzymano nieprawidłową listę obserwacji z API Banku Światowego.',
      'Pole value w odpowiedzi powinno być tablicą obserwacji.',
    );
  }

  const rawIndicator = indicatorName.trim();
  const records: PrototypeRecord[] = [];

  for (const item of rawObservations) {
    if (!item || typeof item !== 'object') {
      continue;
    }

    const obs = item as WorldBankObservation;
    const rawDate =
      obs.TIME_PERIOD === null || obs.TIME_PERIOD === undefined
        ? ''
        : String(obs.TIME_PERIOD).trim();

    if (!rawDate || !rawIndicator) {
      continue;
    }

    let wartosc: number | null = null;
    if (obs.OBS_VALUE !== null && obs.OBS_VALUE !== undefined) {
      const trimmedValue = String(obs.OBS_VALUE).trim();
      if (trimmedValue !== '') {
        const parsed = Number(trimmedValue);
        if (Number.isFinite(parsed)) {
          wartosc = parsed === 0 ? 0 : parsed;
        }
      }
    }

    records.push({
      data: rawDate,
      wskaznik: rawIndicator,
      wartosc,
      jednostka: '%',
    });
  }

  return records;
}

function parsePrototypeYearDate(
  rawDate: string,
): { dateMs: number; dateIso: string; year: number } | null {
  const trimmed = rawDate.trim();
  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    if (year >= 1900 && year <= 2100) {
      const dateMs = Date.UTC(year, 0, 1, 12, 0, 0);
      return {
        dateMs,
        dateIso: `${year}-01-01`,
        year,
      };
    }
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return {
        dateMs: dt.getTime(),
        dateIso: trimmed,
        year,
      };
    }
  }

  return null;
}

/**
 * Buduje strukturę danych wykresów z rekordów w formacie prototypu (data, wskaznik, wartosc, jednostka).
 */
export function buildDatasetFromPrototypeRecords(
  records: PrototypeRecord[],
  sourceName = 'Bank Światowy · Polska (2015–2025)',
  codeByIndicator?: Map<string, string>,
): ImportedDataset {
  const points: IndicatorPoint[] = [];
  let skippedRowsCount = 0;
  let missingValuesCount = 0;

  records.forEach((record, idx) => {
    const parsedDate = parsePrototypeYearDate(record.data);
    const indicator = record.wskaznik.trim();

    if (!parsedDate || !indicator) {
      skippedRowsCount += 1;
      return;
    }

    if (record.wartosc === null) {
      missingValuesCount += 1;
    }

    points.push({
      dateMs: parsedDate.dateMs,
      dateIso: parsedDate.dateIso,
      year: parsedDate.year,
      indicator,
      value: record.wartosc,
      unit: record.jednostka.trim() || '%',
      rowNumber: idx + 1,
    });
  });

  points.sort((a, b) => a.dateMs - b.dateMs || a.rowNumber - b.rowNumber);

  const groupedMap = new Map<string, IndicatorPoint[]>();
  for (const pt of points) {
    const bucket = groupedMap.get(pt.indicator);
    if (bucket) {
      bucket.push(pt);
    } else {
      groupedMap.set(pt.indicator, [pt]);
    }
  }

  const allIndicators = Array.from(groupedMap.keys());
  const seriesList: IndicatorSeries[] = allIndicators.map((indicatorName) => {
    const indicatorPoints = groupedMap.get(indicatorName) ?? [];
    const unit = indicatorPoints.find((pt) => pt.unit !== '')?.unit ?? '%';
    return {
      indicator: indicatorName,
      indicatorCode: codeByIndicator?.get(indicatorName),
      unit,
      points: indicatorPoints,
    };
  });

  const years = Array.from(new Set(points.map((pt) => pt.year))).sort(
    (a, b) => a - b,
  );

  return {
    fileName: sourceName,
    fileFormat: 'api',
    sourceKind: 'api',
    sheetName: null,
    csvDelimiter: null,
    totalRows: points.length,
    skippedRowsCount,
    missingValuesCount,
    years,
    allIndicators,
    seriesList,
  };
}

async function fetchIndicatorObservations(
  endpoint: (typeof WORLD_BANK_ENDPOINTS)[number],
  signal?: AbortSignal,
): Promise<PrototypeRecord[]> {
  let response: Response;
  try {
    response = await fetch(endpoint.url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new WorldBankApiError(
      'Błąd połączenia z publicznym API Banku Światowego.',
      'Sprawdź połączenie z internetem lub spróbuj ponownie za chwilę.',
    );
  }

  if (!response.ok) {
    throw new WorldBankApiError(
      `Serwer API odpowiedział błędem (HTTP ${response.status}).`,
      `Nie udało się pobrać danych dla wskaźnika „${endpoint.label}”.`,
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new WorldBankApiError(
      'Nie udało się odczytać odpowiedzi JSON z API Banku Światowego.',
      `Odpowiedź dla wskaźnika „${endpoint.label}” nie ma poprawnego formatu JSON.`,
    );
  }

  const records = transformWorldBankResponse(json, endpoint.name);
  return records;
}

/**
 * Pobiera w przeglądarce oba wskaźniki z API Banku Światowego i przekształca je do formatu dashboardu.
 */
export async function fetchWorldBankDataset(
  signal?: AbortSignal,
): Promise<ImportedDataset> {
  const results = await Promise.all(
    WORLD_BANK_ENDPOINTS.map(async (endpoint) => ({
      code: endpoint.code,
      records: await fetchIndicatorObservations(endpoint, signal),
    })),
  );

  const codeByIndicator = new Map<string, string>();
  const combinedRecords: PrototypeRecord[] = [];

  for (const res of results) {
    for (const rec of res.records) {
      if (!codeByIndicator.has(rec.wskaznik)) {
        codeByIndicator.set(rec.wskaznik, res.code);
      }
      combinedRecords.push(rec);
    }
  }

  return buildDatasetFromPrototypeRecords(
    combinedRecords,
    'Bank Światowy · Polska (2015–2025)',
    codeByIndicator,
  );
}
