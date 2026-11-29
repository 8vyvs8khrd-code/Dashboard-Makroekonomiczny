export const SAMPLE_CSV_FILENAME = 'przykladowe_wskazniki.csv';

export const SAMPLE_CSV_CONTENT = [
  'data;wskaznik;wartosc;jednostka',
  '2022-03-01;Inflacja CPI;11,0;%',
  '2022-06-01;Inflacja CPI;15,5;%',
  '2022-09-01;Inflacja CPI;;%',
  '2022-12-01;Inflacja CPI;16,6;%',
  '2023-03-01;Inflacja CPI;16,1;%',
  '2023-06-01;Inflacja CPI;11,5;%',
  '2023-09-01;Inflacja CPI;8,2;%',
  '2023-12-01;Inflacja CPI;6,2;%',
  '2024-03-01;Inflacja CPI;2,0;%',
  '2024-06-01;Inflacja CPI;2,6;%',
  '2024-09-01;Inflacja CPI;;%',
  '2024-12-01;Inflacja CPI;4,7;%',
  '2022-03-01;Stopa referencyjna NBP;3,50;%',
  '2022-06-01;Stopa referencyjna NBP;6,00;%',
  '2022-09-01;Stopa referencyjna NBP;6,75;%',
  '2022-12-01;Stopa referencyjna NBP;6,75;%',
  '2023-03-01;Stopa referencyjna NBP;6,75;%',
  '2023-06-01;Stopa referencyjna NBP;6,75;%',
  '2023-09-01;Stopa referencyjna NBP;6,00;%',
  '2023-12-01;Stopa referencyjna NBP;5,75;%',
  '2024-03-01;Stopa referencyjna NBP;5,75;%',
  '2024-06-01;Stopa referencyjna NBP;;%',
  '2024-09-01;Stopa referencyjna NBP;5,75;%',
  '2024-12-01;Stopa referencyjna NBP;5,75;%',
].join('\n');

export function createSampleCsvFile(): File {
  const blob = new Blob(['\uFEFF' + SAMPLE_CSV_CONTENT], {
    type: 'text/csv;charset=utf-8;',
  });
  return new File([blob], SAMPLE_CSV_FILENAME, { type: 'text/csv' });
}

export function downloadSampleCsv(): void {
  const blob = new Blob(['\uFEFF' + SAMPLE_CSV_CONTENT], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = SAMPLE_CSV_FILENAME;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
