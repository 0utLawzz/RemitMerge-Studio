import { ColumnMapping, RemittanceRecord } from '../types';
import { numberToRupeesWords } from './numberToWords';

export interface ParsedCsvGrid {
  headers: string[];
  rows: string[][];
}

/**
 * RFC-4180 compliant CSV parser that preserves duplicate column names by index
 * (crucial because remittance CSVs often contain two separate "DATE" columns).
 */
export function parseRawCsv(text: string): ParsedCsvGrid {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((c) => c !== '')) {
    rows.push(currentRow);
  }

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = rows[0].map((h, idx) => h || `Column ${idx + 1}`);
  const dataRows = rows.slice(1);
  return { headers, rows: dataRows };
}

export function inferColumnMapping(headers: string[]): ColumnMapping {
  const lower = headers.map((h) => h.toLowerCase().trim());

  const findIndex = (predicates: ((h: string) => boolean)[], exclude: number[] = []): number => {
    for (const pred of predicates) {
      const idx = lower.findIndex((h, i) => !exclude.includes(i) && pred(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const formDate = findIndex([
    (h) => h === 'date' || h === 'form date' || h === 'app date',
    (h) => h.includes('date'),
  ]);

  const chequeDate = findIndex(
    [
      (h) => h === 'dated' || h === 'cheque date' || h === 'c date',
      (h) => h === 'date' || h.includes('date'),
    ],
    formDate >= 0 ? [formDate] : []
  );

  const amountFigure = findIndex([
    (h) => h.includes('amount (f)') || h.includes('figure') || h === 'amount',
    (h) => h.includes('amt') && !h.includes('word'),
  ]);

  const amountWords = findIndex([
    (h) => h.includes('word'),
    (h) => h.includes('amount (w)'),
  ]);

  const chequeNo = findIndex([
    (h) => h === 'c no' || h === 'c.no' || h.includes('cheque') || h.includes('chq'),
    (h) => h.includes('instrument'),
  ]);

  const branch = findIndex([
    (h) => h.includes('branch'),
  ]);

  const serialNo = findIndex([
    (h) => h === 's#' || h === 'sr#' || h === 's.no' || h === 'sr no' || h.includes('serial'),
  ]);

  const beneficiaryName = findIndex([
    (h) => h.includes('beneficiary') || h === 'name' || h.includes('payee'),
  ]);

  return {
    serialNo,
    formDate,
    amountFigure,
    amountWords,
    chequeNo,
    chequeDate: chequeDate >= 0 ? chequeDate : formDate,
    branch,
    beneficiaryName,
  };
}

export function applyMappingToGrid(
  grid: ParsedCsvGrid,
  mapping: ColumnMapping
): RemittanceRecord[] {
  return grid.rows.map((row, idx) => {
    const get = (colIdx: number) => (colIdx >= 0 && colIdx < row.length ? row[colIdx] : '');
    const rawColumns: Record<string, string> = {};
    grid.headers.forEach((h, hIdx) => {
      const key = rawColumns[h] !== undefined ? `${h} (${hIdx + 1})` : h;
      rawColumns[key] = row[hIdx] ?? '';
    });

    const amountFigure = get(mapping.amountFigure);
    const rawWords = get(mapping.amountWords);

    return {
      id: `rec-${Date.now()}-${idx + 1}`,
      serialNo: get(mapping.serialNo) || String(idx + 1),
      formDate: get(mapping.formDate),
      amountFigure,
      amountWords: rawWords || numberToRupeesWords(amountFigure),
      chequeNo: get(mapping.chequeNo),
      chequeDate: get(mapping.chequeDate) || get(mapping.formDate),
      branch: get(mapping.branch),
      beneficiaryName: mapping.beneficiaryName >= 0 ? get(mapping.beneficiaryName) : undefined,
      selected: true,
      rawColumns,
    };
  });
}

export function exportRecordsToCsv(records: RemittanceRecord[]): string {
  const headers = ['S#', 'DATE', 'AMOUNT (F)', 'AMOUNT (WORDS)', 'C NO', 'DATED', 'BRANCH', 'BENEFICIARY'];
  const escape = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const lines = [
    headers.join(','),
    ...records.map((r) =>
      [
        r.serialNo,
        r.formDate,
        r.amountFigure,
        r.amountWords,
        r.chequeNo,
        r.chequeDate,
        r.branch,
        r.beneficiaryName ?? '',
      ]
        .map(escape)
        .join(',')
    ),
  ];

  return lines.join('\r\n');
}
