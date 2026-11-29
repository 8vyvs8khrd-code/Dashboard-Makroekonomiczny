export const REQUIRED_COLUMNS = [
  'data',
  'wskaznik',
  'wartosc',
  'jednostka',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export type SupportedFileFormat = 'csv' | 'xls' | 'xlsx';
export type DatasetSourceFormat = SupportedFileFormat | 'api';

export interface PrototypeRecord {
  data: string;
  wskaznik: string;
  wartosc: number | null;
  jednostka: string;
}

export interface IndicatorPoint {
  dateMs: number;
  dateIso: string;
  year: number;
  indicator: string;
  value: number | null;
  unit: string;
  rowNumber: number;
}

export interface IndicatorSeries {
  indicator: string;
  indicatorCode?: string;
  unit: string;
  points: IndicatorPoint[];
}

export interface YearRange {
  from: number;
  to: number;
}

export interface YoYCalculationResult {
  currentYear: number | null;
  previousYear: number | null;
  currentValue: number | null;
  previousValue: number | null;
  deltaPp: number | null;
  reasonIfMissing: string | null;
}

export interface ImportedDataset {
  fileName: string;
  fileFormat: DatasetSourceFormat;
  sourceKind?: 'api' | 'file';
  sheetName: string | null;
  csvDelimiter: ',' | ';' | null;
  totalRows: number;
  skippedRowsCount: number;
  missingValuesCount: number;
  years: number[];
  allIndicators: string[];
  seriesList: IndicatorSeries[];
}

export class FileImportError extends Error {
  public readonly details?: string;
  public readonly missingColumns?: RequiredColumn[];
  public readonly foundColumns?: string[];

  constructor(
    message: string,
    options?: {
      details?: string;
      missingColumns?: RequiredColumn[];
      foundColumns?: string[];
    },
  ) {
    super(message);
    this.name = 'FileImportError';
    this.details = options?.details;
    this.missingColumns = options?.missingColumns;
    this.foundColumns = options?.foundColumns;
  }
}
