import * as XLSX from 'xlsx';
import {
  FileImportError,
  ImportedDataset,
  IndicatorPoint,
  IndicatorSeries,
  REQUIRED_COLUMNS,
  RequiredColumn,
  SupportedFileFormat,
} from '../types/series';

type RawCell = string | number | boolean | Date | null | undefined;

const COLUMN_DISPLAY_LABELS: Record<RequiredColumn, string> = {
  data: 'data',
  wskaznik: 'wskaznik',
  wartosc: 'wartosc',
  jednostka: 'jednostka',
};

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function normalizeHeaderName(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return '';
  }
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/ą/g, 'a')
    .replace(/ć/g, 'c')
    .replace(/ę/g, 'e')
    .replace(/ł/g, 'l')
    .replace(/ń/g, 'n')
    .replace(/ó/g, 'o')
    .replace(/ś/g, 's')
    .replace(/[źż]/g, 'z');
}

function detectFileFormat(fileName: string): SupportedFileFormat {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.xls')) return 'xls';
  if (lower.endsWith('.xlsx')) return 'xlsx';
  throw new FileImportError(
    'Nieobsługiwany format pliku. Wybierz plik CSV, XLS lub XLSX.',
    {
      details: `Wybrany plik „${fileName}” nie ma rozszerzenia .csv, .xls ani .xlsx.`,
    },
  );
}

/**
 * Wykrywa separator CSV (przecinek lub średnik) analizując pierwsze niepuste linie poza cudzysłowami.
 */
export function detectCsvDelimiter(csvText: string): ',' | ';' {
  const cleanText = stripBom(csvText);
  const sampleLines = cleanText
    .split(/\r\n|\n|\r/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 5);

  let commaCount = 0;
  let semicolonCount = 0;

  for (const line of sampleLines) {
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (!inQuotes) {
        if (ch === ',') commaCount += 1;
        if (ch === ';') semicolonCount += 1;
      }
    }
  }

  return semicolonCount > commaCount ? ';' : ',';
}

/**
 * Parsuje tekst CSV obsługując cudzysłowy, znaki nowej linii w cudzysłowach oraz separator , lub ;.
 */
export function parseCsvMatrix(
  csvText: string,
  delimiter: ',' | ';',
): string[][] {
  const text = stripBom(csvText);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function buildLocalDate(
  year: number,
  month: number,
  day: number,
): { dateMs: number; dateIso: string; year: number } | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    dateMs: date.getTime(),
    dateIso: `${year}-${pad2(month)}-${pad2(day)}`,
    year,
  };
}

function parseDateCell(
  raw: RawCell,
): { dateMs: number; dateIso: string; year: number } | null {
  if (raw === null || raw === undefined) return null;

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    // Kompensacja zaokrąglenia ułamków sekund z arkuszy Excel (np. 23:59:59 dnia poprzedniego)
    const adjusted = new Date(raw.getTime() + 60_000);
    return buildLocalDate(
      adjusted.getFullYear(),
      adjusted.getMonth() + 1,
      adjusted.getDate(),
    );
  }

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    // Jeśli w kolumnie wpisano bezpośrednio 4-cyfrowy rok (np. 2023)
    if (Number.isInteger(raw) && raw >= 1900 && raw <= 2100) {
      return buildLocalDate(raw, 1, 1);
    }
    // Numeryczny serial daty Excela
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return buildLocalDate(parsed.y, parsed.m, parsed.d);
    }
    return null;
  }

  const text = String(raw).trim();
  if (!text) return null;

  // YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD (opcjonalnie z częścią czasową T...)
  const isoMatch = text.match(
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/,
  );
  if (isoMatch) {
    return buildLocalDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
  }

  // DD.MM.YYYY, DD-MM-YYYY, DD/MM/YYYY
  const euMatch = text.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s.*)?$/,
  );
  if (euMatch) {
    return buildLocalDate(
      Number(euMatch[3]),
      Number(euMatch[2]),
      Number(euMatch[1]),
    );
  }

  // YYYY-MM lub YYYY/MM
  const ymMatch = text.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (ymMatch) {
    return buildLocalDate(Number(ymMatch[1]), Number(ymMatch[2]), 1);
  }

  // Sam rok YYYY
  const yearOnlyMatch = text.match(/^(\d{4})$/);
  if (yearOnlyMatch) {
    const year = Number(yearOnlyMatch[1]);
    if (year >= 1900 && year <= 2100) {
      return buildLocalDate(year, 1, 1);
    }
  }

  const fallback = new Date(text);
  if (!Number.isNaN(fallback.getTime())) {
    return buildLocalDate(
      fallback.getUTCFullYear(),
      fallback.getUTCMonth() + 1,
      fallback.getUTCDate(),
    );
  }

  return null;
}

/**
 * Parsuje wartość liczbową. Pusta komórka lub pusty ciąg ZAWSZE zwraca null (brak danych), nigdy 0.
 */
function parseValueCell(raw: RawCell): { value: number | null; valid: boolean } {
  if (raw === null || raw === undefined) {
    return { value: null, valid: true };
  }

  if (typeof raw === 'number') {
    if (Number.isFinite(raw)) {
      return { value: raw === 0 ? 0 : raw, valid: true };
    }
    return { value: null, valid: false };
  }

  if (typeof raw === 'boolean') {
    return { value: null, valid: false };
  }

  const trimmed = String(raw).trim();
  if (trimmed === '') {
    return { value: null, valid: true };
  }

  // Usuń spacje/twarde spacje pełniące rolę separatora tysięcy
  let normalized = trimmed.replace(/[\s\u00A0]/g, '');

  // Obsługa formatu liczbowego z przecinkiem dziesiętnym (np. 12,34 lub 1.234,56)
  if (normalized.includes(',') && normalized.includes('.')) {
    const lastComma = normalized.lastIndexOf(',');
    const lastDot = normalized.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  const numeric = Number(normalized);
  if (Number.isFinite(numeric)) {
    return { value: numeric === 0 ? 0 : numeric, valid: true };
  }

  return { value: null, valid: false };
}

function resolveRequiredColumns(
  headerRow: RawCell[],
): Record<RequiredColumn, number> {
  const indexMap = new Map<string, number>();
  const rawFoundHeaders: string[] = [];

  headerRow.forEach((cell, idx) => {
    const rawStr = cell === null || cell === undefined ? '' : String(cell).trim();
    if (rawStr !== '') {
      rawFoundHeaders.push(rawStr);
    }
    const normalized = normalizeHeaderName(cell);
    if (normalized && !indexMap.has(normalized)) {
      indexMap.set(normalized, idx);
    }
  });

  const missingColumns: RequiredColumn[] = [];
  const resolved: Partial<Record<RequiredColumn, number>> = {};

  for (const reqCol of REQUIRED_COLUMNS) {
    const idx = indexMap.get(reqCol);
    if (idx === undefined) {
      missingColumns.push(reqCol);
    } else {
      resolved[reqCol] = idx;
    }
  }

  if (missingColumns.length > 0) {
    const missingLabel = missingColumns
      .map((col) => `„${COLUMN_DISPLAY_LABELS[col]}”`)
      .join(', ');
    const plural = missingColumns.length > 1;
    const message = plural
      ? `Brak wymaganych kolumn w pliku: ${missingLabel}.`
      : `Brak wymaganej kolumny w pliku: ${missingLabel}.`;

    const foundText =
      rawFoundHeaders.length > 0
        ? `Wykryte nagłówki w pierwszym wierszu: ${rawFoundHeaders.join(', ')}.`
        : 'Pierwszy wiersz pliku nie zawiera żadnych nagłówków.';

    throw new FileImportError(message, {
      missingColumns,
      foundColumns: rawFoundHeaders,
      details: `${foundText} Wymagane nagłówki to: data, wskaznik, wartosc, jednostka.`,
    });
  }

  return resolved as Record<RequiredColumn, number>;
}

function buildDatasetFromMatrix(
  matrix: RawCell[][],
  meta: {
    fileName: string;
    fileFormat: SupportedFileFormat;
    sheetName: string | null;
    csvDelimiter: ',' | ';' | null;
  },
): ImportedDataset {
  const nonEmptyRows = matrix.filter((row) =>
    row.some(
      (cell) =>
        cell !== null &&
        cell !== undefined &&
        String(cell).trim() !== '',
    ),
  );

  if (nonEmptyRows.length === 0) {
    throw new FileImportError('Wybrany plik jest pusty.', {
      details:
        'Plik nie zawiera żadnych wierszy z danymi ani wiersza nagłówkowego (data, wskaznik, wartosc, jednostka).',
    });
  }

  const [headerRow, ...dataRows] = nonEmptyRows;
  const colIndex = resolveRequiredColumns(headerRow);

  if (dataRows.length === 0) {
    throw new FileImportError('Plik zawiera nagłówki, ale nie ma w nim wierszy z danymi.', {
      details: 'Dodaj co najmniej jeden wiersz danych poniżej wiersza nagłówkowego.',
    });
  }

  const points: IndicatorPoint[] = [];
  let skippedRowsCount = 0;
  let missingValuesCount = 0;

  dataRows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    const rawDate = row[colIndex.data];
    const rawIndicator = row[colIndex.wskaznik];
    const rawValue = row[colIndex.wartosc];
    const rawUnit = row[colIndex.jednostka];

    const indicator =
      rawIndicator === null || rawIndicator === undefined
        ? ''
        : String(rawIndicator).trim();
    const parsedDate = parseDateCell(rawDate);

    if (!parsedDate || !indicator) {
      skippedRowsCount += 1;
      return;
    }

    const parsedValue = parseValueCell(rawValue);
    if (!parsedValue.valid) {
      // Niepoprawny zapis niebędący liczbą traktujemy ostrożnie jako brak danych,
      // natomiast puste komórki (valid: true, value: null) są w pełni oczekiwane.
      missingValuesCount += 1;
    } else if (parsedValue.value === null) {
      missingValuesCount += 1;
    }

    const unit =
      rawUnit === null || rawUnit === undefined ? '' : String(rawUnit).trim();

    points.push({
      dateMs: parsedDate.dateMs,
      dateIso: parsedDate.dateIso,
      year: parsedDate.year,
      indicator,
      value: parsedValue.value,
      unit,
      rowNumber,
    });
  });

  if (points.length === 0) {
    throw new FileImportError(
      'Nie znaleziono poprawnych wierszy danych do narysowania wykresów.',
      {
        details:
          'Sprawdź format kolumny „data” (np. RRRR-MM-DD lub DD.MM.RRRR) oraz upewnij się, że kolumna „wskaznik” nie jest pusta.',
      },
    );
  }

  // Sortowanie rosnąco według daty (stabilne względem kolejności w pliku)
  points.sort((a, b) => a.dateMs - b.dateMs || a.rowNumber - b.rowNumber);

  // Grupowanie według wskaźnika z zachowaniem kolejności wystąpienia
  const groupedMap = new Map<string, IndicatorPoint[]>();
  for (const point of points) {
    const bucket = groupedMap.get(point.indicator);
    if (bucket) {
      bucket.push(point);
    } else {
      groupedMap.set(point.indicator, [point]);
    }
  }

  const allIndicators = Array.from(groupedMap.keys());
  const seriesList: IndicatorSeries[] = allIndicators.map((indicatorName) => {
    const indicatorPoints = groupedMap.get(indicatorName) ?? [];
    const firstNonEmptyUnit =
      indicatorPoints.find((pt) => pt.unit !== '')?.unit ?? '';
    return {
      indicator: indicatorName,
      unit: firstNonEmptyUnit,
      points: indicatorPoints,
    };
  });

  const years = Array.from(new Set(points.map((pt) => pt.year))).sort(
    (a, b) => a - b,
  );

  return {
    fileName: meta.fileName,
    fileFormat: meta.fileFormat,
    sheetName: meta.sheetName,
    csvDelimiter: meta.csvDelimiter,
    totalRows: points.length,
    skippedRowsCount,
    missingValuesCount,
    years,
    allIndicators,
    seriesList,
  };
}

/**
 * Odczytuje lokalny plik CSV, XLS lub XLSX wyłącznie w przeglądarce.
 * Dla arkuszy Excel zawsze odczytuje pierwszy arkusz.
 */
export async function importIndicatorFile(
  file: File,
): Promise<ImportedDataset> {
  const fileFormat = detectFileFormat(file.name);

  if (fileFormat === 'csv') {
    const text = await file.text();
    const delimiter = detectCsvDelimiter(text);
    const matrix = parseCsvMatrix(text, delimiter);
    return buildDatasetFromMatrix(matrix, {
      fileName: file.name,
      fileFormat,
      sheetName: null,
      csvDelimiter: delimiter,
    });
  }

  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;

  try {
    workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
    });
  } catch {
    throw new FileImportError('Nie udało się odczytać pliku Excel.', {
      details:
        'Plik może być uszkodzony, zaszyfrowany hasłem albo nie jest prawidłowym arkuszem XLS/XLSX.',
    });
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new FileImportError('Skoroszyt Excel nie zawiera żadnego arkusza.', {
      details: 'Upewnij się, że pierwszy arkusz w pliku zawiera dane.',
    });
  }

  const firstSheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<RawCell[]>(firstSheet, {
    header: 1,
    defval: null,
    raw: true,
  });

  return buildDatasetFromMatrix(matrix, {
    fileName: file.name,
    fileFormat,
    sheetName: firstSheetName,
    csvDelimiter: null,
  });
}
