import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatAmountNumber, formatDateDDMMMYYYY, parseNumericAmount } from '../data/defaultData';
import { ColumnMapping, RemittanceRecord } from '../types';
import {
  ParsedCsvGrid,
  applyMappingToGrid,
  exportRecordsToCsv,
  inferColumnMapping,
  parseRawCsv,
} from '../utils/csvParser';
import { numberToRupeesWords } from '../utils/numberToWords';
import { downloadBytesAsFile } from '../utils/pdfExporter';

const MONTHS_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function toIsoDateValue(raw: string): string {
  const formatted = formatDateDDMMMYYYY(raw);
  const m = formatted.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
  if (!m) return '';
  const mm = MONTHS_MAP[m[2].toLowerCase()];
  if (!mm) return '';
  return `${m[3]}-${mm}-${m[1]}`;
}

function fromIsoToDisplayDate(iso: string): string {
  if (!iso) return '';
  return formatDateDDMMMYYYY(iso);
}

type FilterableColKey = 'formDate' | 'amountFigure' | 'amountWords';

interface DataWorkspaceProps {
  records: RemittanceRecord[];
  onChangeRecords: (records: RemittanceRecord[]) => void;
  onPreviewRecord: (recordId: string) => void;
  onResetToSample: () => void;
  onSaveToArchive: (status: 'Prepared' | 'Printed' | 'Dispatched') => void;
}

export const DataWorkspace: React.FC<DataWorkspaceProps> = ({
  records,
  onChangeRecords,
  onPreviewRecord,
  onResetToSample,
  onSaveToArchive,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [chequeFilter, setChequeFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [columnFilters, setColumnFilters] = useState<Record<FilterableColKey, string>>({
    formDate: 'ALL',
    amountFigure: 'ALL',
    amountWords: 'ALL',
  });
  const [openFilterMenu, setOpenFilterMenu] = useState<{
    key: FilterableColKey;
    top: number;
    left: number;
  } | null>(null);
  const [pendingGrid, setPendingGrid] = useState<ParsedCsvGrid | null>(null);
  const [pendingMapping, setPendingMapping] = useState<ColumnMapping | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [importError, setImportError] = useState<string>('');

  useEffect(() => {
    if (!openFilterMenu) return;
    const close = () => setOpenFilterMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [openFilterMenu]);

  const uniqueCheques = useMemo(() => {
    return Array.from(new Set(records.map((r) => r.chequeNo).filter(Boolean)));
  }, [records]);

  const uniqueBranches = useMemo(() => {
    return Array.from(new Set(records.map((r) => r.branch).filter(Boolean))).sort();
  }, [records]);

  const uniqueColumnValues = useMemo(() => {
    const buildList = (getter: (r: RemittanceRecord) => string) => {
      const counts = new Map<string, number>();
      for (const r of records) {
        const val = getter(r);
        counts.set(val, (counts.get(val) ?? 0) + 1);
      }
      return Array.from(counts.entries()).map(([value, count]) => ({ value, count }));
    };

    return {
      formDate: buildList((r) => formatDateDDMMMYYYY(r.formDate) || r.formDate),
      amountFigure: buildList((r) => r.amountFigure),
      amountWords: buildList((r) => r.amountWords),
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (chequeFilter !== 'ALL' && r.chequeNo !== chequeFilter) return false;
      if (branchFilter !== 'ALL' && r.branch !== branchFilter) return false;
      const normFormDate = formatDateDDMMMYYYY(r.formDate) || r.formDate;
      if (columnFilters.formDate !== 'ALL' && normFormDate !== columnFilters.formDate) {
        return false;
      }
      if (columnFilters.amountFigure !== 'ALL' && r.amountFigure !== columnFilters.amountFigure) {
        return false;
      }
      if (columnFilters.amountWords !== 'ALL' && r.amountWords !== columnFilters.amountWords) {
        return false;
      }
      if (!q) return true;
      const rawMatch = r.rawColumns
        ? Object.values(r.rawColumns).some((val) => String(val).toLowerCase().includes(q))
        : false;
      return (
        r.serialNo.toLowerCase().includes(q) ||
        r.chequeNo.toLowerCase().includes(q) ||
        r.branch.toLowerCase().includes(q) ||
        r.amountWords.toLowerCase().includes(q) ||
        r.amountFigure.toLowerCase().includes(q) ||
        (r.beneficiaryName ?? '').toLowerCase().includes(q) ||
        (r.beneficiaryId ?? '').toLowerCase().includes(q) ||
        (r.companyNtn ?? '').toLowerCase().includes(q) ||
        (r.accountNumber ?? '').toLowerCase().includes(q) ||
        rawMatch
      );
    });
  }, [records, searchQuery, chequeFilter, branchFilter, columnFilters]);

  const hasActiveColumnFilters =
    columnFilters.formDate !== 'ALL' ||
    columnFilters.amountFigure !== 'ALL' ||
    columnFilters.amountWords !== 'ALL';

  const hasAnyActiveFilter =
    Boolean(searchQuery.trim()) ||
    chequeFilter !== 'ALL' ||
    branchFilter !== 'ALL' ||
    hasActiveColumnFilters;

  const selectedRecords = useMemo(() => records.filter((r) => r.selected), [records]);
  const totalSelectedAmount = useMemo(
    () => selectedRecords.reduce((acc, r) => acc + parseNumericAmount(r.amountFigure), 0),
    [selectedRecords]
  );

  const allFilteredSelected =
    filteredRecords.length > 0 && filteredRecords.every((r) => r.selected);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setImportError('');
    try {
      const text = await file.text();
      const grid = parseRawCsv(text);
      if (grid.headers.length === 0 || grid.rows.length === 0) {
        setImportError('The uploaded CSV appears empty or missing data rows.');
        return;
      }
      const inferred = inferColumnMapping(grid.headers);
      setImportFileName(file.name);
      setPendingGrid(grid);
      setPendingMapping(inferred);
    } catch {
      setImportError('Could not read the selected CSV file. Ensure it is UTF-8 comma-separated.');
    }
  };

  const applyPendingImport = () => {
    if (!pendingGrid || !pendingMapping) return;
    const mapped = applyMappingToGrid(pendingGrid, pendingMapping);
    onChangeRecords(mapped);
    setPendingGrid(null);
    setPendingMapping(null);
  };

  const toggleAllFiltered = () => {
    const filteredIds = new Set(filteredRecords.map((r) => r.id));
    onChangeRecords(
      records.map((r) => (filteredIds.has(r.id) ? { ...r, selected: !allFilteredSelected } : r))
    );
  };

  const updateField = (id: string, key: keyof RemittanceRecord, value: string | boolean) => {
    onChangeRecords(
      records.map((r) => {
        if (r.id !== id) return r;
        if (key === 'amountFigure') {
          const strVal = String(value);
          return {
            ...r,
            amountFigure: strVal,
            amountWords: numberToRupeesWords(strVal),
          };
        }
        return { ...r, [key]: value };
      })
    );
  };

  const addNewRow = () => {
    const last = records[records.length - 1];
    const nextSerial = String(records.length + 1);
    const amountFig = last?.amountFigure ?? '0';
    const newRow: RemittanceRecord = {
      id: `rec-${Date.now()}`,
      serialNo: nextSerial,
      formDate: last?.formDate ?? '08-Sep-2026',
      amountFigure: amountFig,
      amountWords: last?.amountWords || numberToRupeesWords(amountFig),
      chequeNo: last?.chequeNo ?? '',
      chequeDate: last?.chequeDate ?? last?.formDate ?? '',
      branch: last?.branch ?? '',
      selected: true,
    };
    onChangeRecords([...records, newRow]);
  };

  const duplicateRow = (rec: RemittanceRecord) => {
    const clone: RemittanceRecord = {
      ...rec,
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      serialNo: String(records.length + 1),
    };
    onChangeRecords([...records, clone]);
  };

  const deleteRow = (id: string) => {
    onChangeRecords(records.filter((r) => r.id !== id));
  };

  const handleDownloadCsv = () => {
    const csvStr = exportRecordsToCsv(records);
    const bytes = new TextEncoder().encode(csvStr);
    downloadBytesAsFile(
      bytes,
      `Remittance_Batch_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const mappingFields: { key: keyof ColumnMapping; label: string }[] = [
    { key: 'serialNo', label: 'Serial No (S#)' },
    { key: 'formDate', label: 'Form Date' },
    { key: 'amountFigure', label: 'Amount (Figure)' },
    { key: 'amountWords', label: 'Amount (Words)' },
    { key: 'chequeNo', label: 'Cheque No (C NO)' },
    { key: 'chequeDate', label: 'Cheque Dated' },
    { key: 'branch', label: 'Branch Name & Code' },
    { key: 'beneficiaryName', label: 'Beneficiary (Optional)' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      {/* Top Workspace Header & Quantitative Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            CSV Batch Data &amp; Record Sheet
          </h1>
          <p className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{records.length} total rows</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-900">{selectedRecords.length} selected for merge</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium text-[#6A1ED8]">
              PKR {totalSelectedAmount.toLocaleString('en-PK')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{uniqueCheques.length} cheque instruments</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={(e) => {
              handleFileChange(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={addNewRow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Row
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onSaveToArchive('Prepared')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Batch Record
          </button>
          <button
            type="button"
            onClick={onResetToSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Restore attached sample CSV data"
          >
            <RotateCcw className="w-4 h-4" />
            Sample Data
          </button>
        </div>
      </div>

      {importError && (
        <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {importError}
        </div>
      )}

      {/* CSV Column Mapping Drawer when a new CSV is uploaded */}
      {pendingGrid && pendingMapping && (
        <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Verify CSV Column Mapping — {importFileName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {pendingGrid.rows.length} rows detected · {pendingGrid.headers.length} columns (duplicate headers are preserved by column index)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingGrid(null);
                  setPendingMapping(null);
                }}
                className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyPendingImport}
                className="px-4 py-1.5 text-sm font-medium rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] cursor-pointer"
              >
                Import {pendingGrid.rows.length} Rows
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {mappingFields.map((mf) => (
              <label key={mf.key} className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">{mf.label}</span>
                <select
                  value={pendingMapping[mf.key]}
                  onChange={(e) =>
                    setPendingMapping({
                      ...pendingMapping,
                      [mf.key]: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#6A1ED8]/30 focus:border-[#6A1ED8]"
                >
                  <option value={-1}>— Not Mapped —</option>
                  {pendingGrid.headers.map((header, idx) => (
                    <option key={`${header}-${idx}`} value={idx}>
                      Col {idx + 1}: {header} (e.g. &quot;{pendingGrid.rows[0]?.[idx] ?? ''}&quot;)
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Global Quick-Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#6A1ED8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by recipient name, CNIC / NTN, branch code, cheque no, S#, or amount..."
              aria-label="Global quick search remittance records"
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#F7F5FB] border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6A1ED8]/25 focus:border-[#6A1ED8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              aria-label="Filter by branch code or branch name"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#6A1ED8] max-w-[240px]"
            >
              <option value="ALL">All Branches ({uniqueBranches.length})</option>
              {uniqueBranches.map((br) => (
                <option key={br} value={br}>
                  {br}
                </option>
              ))}
            </select>

            <span className="text-xs font-mono text-slate-500 px-1.5 whitespace-nowrap">
              {filteredRecords.length} of {records.length} shown
            </span>

            {hasAnyActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setChequeFilter('ALL');
                  setBranchFilter('ALL');
                  setColumnFilters({ formDate: 'ALL', amountFigure: 'ALL', amountWords: 'ALL' });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#FFF3EC] border border-[#FB5902]/30 text-[#D94A00] hover:bg-[#FB5902]/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3 h-3" /> Clear Filters
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setChequeFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chequeFilter === 'ALL'
                ? 'bg-[#270A54] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            All Cheques ({records.length})
          </button>
          {uniqueCheques.map((cNo) => (
            <button
              key={cNo}
              type="button"
              onClick={() => setChequeFilter(cNo)}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chequeFilter === cNo
                  ? 'bg-[#6A1ED8] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {cNo}
            </button>
          ))}
        </div>
      </div>

      {/* Spreadsheet Data Grid */}
      {records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-3">
          <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">No remittance records loaded</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Import your CSV file or reload the sample remittance dataset to start merging forms and printing half-A4 dispatch labels.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] cursor-pointer"
            >
              Import CSV File
            </button>
            <button
              type="button"
              onClick={onResetToSample}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Load Sample Data
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleAllFiltered}
                      aria-label="Select all visible rows"
                      className="w-4 h-4 rounded border-slate-300 accent-[#6A1ED8] cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-2 w-16">S#</th>
                  <th className="py-2.5 px-2 w-36">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setOpenFilterMenu((cur) =>
                          cur?.key === 'formDate'
                            ? null
                            : { key: 'formDate', top: rect.bottom + 6, left: rect.left }
                        );
                      }}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                        columnFilters.formDate !== 'ALL'
                          ? 'bg-[#6A1ED8]/10 text-[#6A1ED8]'
                          : 'hover:bg-slate-200/70 text-slate-700'
                      }`}
                      title="Filter by Form Date"
                    >
                      <span>Form Date</span>
                      {columnFilters.formDate !== 'ALL' ? (
                        <Filter className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 w-32 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setOpenFilterMenu((cur) =>
                          cur?.key === 'amountFigure'
                            ? null
                            : {
                                key: 'amountFigure',
                                top: rect.bottom + 6,
                                left: Math.max(12, rect.right - 220),
                              }
                        );
                      }}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                        columnFilters.amountFigure !== 'ALL'
                          ? 'bg-[#6A1ED8]/10 text-[#6A1ED8]'
                          : 'hover:bg-slate-200/70 text-slate-700'
                      }`}
                      title="Filter by Amount (F)"
                    >
                      <span>Amount (F)</span>
                      {columnFilters.amountFigure !== 'ALL' ? (
                        <Filter className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 min-w-[220px]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        setOpenFilterMenu((cur) =>
                          cur?.key === 'amountWords'
                            ? null
                            : { key: 'amountWords', top: rect.bottom + 6, left: rect.left }
                        );
                      }}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                        columnFilters.amountWords !== 'ALL'
                          ? 'bg-[#6A1ED8]/10 text-[#6A1ED8]'
                          : 'hover:bg-slate-200/70 text-slate-700'
                      }`}
                      title="Filter by Amount (Words)"
                    >
                      <span>Amount (Words)</span>
                      {columnFilters.amountWords !== 'ALL' ? (
                        <Filter className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 w-32">Cheque No</th>
                  <th className="py-2.5 px-2 w-36">Dated</th>
                  <th className="py-2.5 px-3 min-w-[200px]">Branch</th>
                  <th className="py-2.5 px-3 min-w-[160px]">Beneficiary Override</th>
                  <th className="py-2.5 px-3 min-w-[140px]">CNIC / ID</th>
                  <th className="py-2.5 px-3 min-w-[140px]">Beneficiary NTN</th>
                  <th className="py-2.5 pl-2 pr-4 w-28 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    className={`transition-colors ${
                      rec.selected ? 'bg-white hover:bg-slate-50/80' : 'bg-slate-50/40 text-slate-400'
                    }`}
                  >
                    <td className="py-2 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={rec.selected}
                        onChange={(e) => updateField(rec.id, 'selected', e.target.checked)}
                        aria-label={`Select record ${rec.serialNo}`}
                        className="w-4 h-4 rounded border-slate-300 accent-[#6A1ED8] cursor-pointer"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={rec.serialNo}
                        onChange={(e) => updateField(rec.id, 'serialNo', e.target.value)}
                        className="w-full font-mono text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={formatDateDDMMMYYYY(rec.formDate) || rec.formDate}
                          onChange={(e) => updateField(rec.id, 'formDate', e.target.value)}
                          className="w-full font-mono text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded pl-1.5 pr-6 py-1 focus:outline-none"
                        />
                        <div
                          className="relative w-5 h-5 shrink-0 -ml-5 flex items-center justify-center text-slate-400 hover:text-[#6A1ED8] rounded"
                          title="Pick date from calendar"
                        >
                          <Calendar className="w-3.5 h-3.5 pointer-events-none" />
                          <input
                            type="date"
                            aria-label={`Pick form date for row ${rec.serialNo}`}
                            value={toIsoDateValue(rec.formDate)}
                            onChange={(e) => {
                              if (e.target.value) {
                                updateField(rec.id, 'formDate', fromIsoToDisplayDate(e.target.value));
                              }
                            }}
                            className="date-picker-overlay absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <input
                        type="text"
                        value={rec.amountFigure}
                        onChange={(e) => updateField(rec.id, 'amountFigure', e.target.value)}
                        title={`Formatted: ${formatAmountNumber(rec.amountFigure, true)} (auto-updates Amount in Words)`}
                        className="w-full text-right font-mono font-medium text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        value={rec.amountWords}
                        onChange={(e) => updateField(rec.id, 'amountWords', e.target.value)}
                        placeholder="Auto-filled from Amount (F)"
                        className="w-full text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={rec.chequeNo}
                        onChange={(e) => updateField(rec.id, 'chequeNo', e.target.value)}
                        className="w-full font-mono text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={formatDateDDMMMYYYY(rec.chequeDate) || rec.chequeDate}
                          onChange={(e) => updateField(rec.id, 'chequeDate', e.target.value)}
                          className="w-full font-mono text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded pl-1.5 pr-6 py-1 focus:outline-none"
                        />
                        <div
                          className="relative w-5 h-5 shrink-0 -ml-5 flex items-center justify-center text-slate-400 hover:text-[#6A1ED8] rounded"
                          title="Pick cheque date from calendar"
                        >
                          <Calendar className="w-3.5 h-3.5 pointer-events-none" />
                          <input
                            type="date"
                            aria-label={`Pick cheque date for row ${rec.serialNo}`}
                            value={toIsoDateValue(rec.chequeDate)}
                            onChange={(e) => {
                              if (e.target.value) {
                                updateField(rec.id, 'chequeDate', fromIsoToDisplayDate(e.target.value));
                              }
                            }}
                            className="date-picker-overlay absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        value={rec.branch}
                        onChange={(e) => updateField(rec.id, 'branch', e.target.value)}
                        className="w-full text-xs bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        value={rec.beneficiaryName ?? ''}
                        placeholder="Uses Batch Default"
                        onChange={(e) => updateField(rec.id, 'beneficiaryName', e.target.value)}
                        className="w-full text-xs placeholder:text-slate-400 bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        value={rec.beneficiaryId ?? ''}
                        placeholder="CNIC / ID"
                        onChange={(e) => updateField(rec.id, 'beneficiaryId', e.target.value)}
                        className="w-full font-mono text-xs placeholder:text-slate-400 bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        value={rec.companyNtn ?? ''}
                        placeholder="Uses Batch Default"
                        onChange={(e) => updateField(rec.id, 'companyNtn', e.target.value)}
                        className="w-full font-mono text-xs placeholder:text-slate-400 bg-transparent border border-transparent hover:border-slate-200 focus:border-[#6A1ED8] focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 pl-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPreviewRecord(rec.id)}
                          title="Preview this record on form"
                          className="p-1.5 rounded text-slate-500 hover:text-[#6A1ED8] hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateRow(rec)}
                          title="Duplicate row"
                          className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRow(rec.id)}
                          title="Delete row"
                          className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Column Quick-Filter Dropdown Popover */}
      {openFilterMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: `${Math.min(openFilterMenu.top, window.innerHeight - 280)}px`,
            left: `${Math.min(openFilterMenu.left, window.innerWidth - 260)}px`,
          }}
          className="z-50 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-2 text-xs"
        >
          <div className="px-3 pb-2 mb-1 border-b border-slate-100 flex items-center justify-between">
            <span className="font-semibold text-slate-800">
              {openFilterMenu.key === 'formDate'
                ? 'Filter by Form Date'
                : openFilterMenu.key === 'amountFigure'
                ? 'Filter by Amount (F)'
                : 'Filter by Amount (Words)'}
            </span>
            {columnFilters[openFilterMenu.key] !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setColumnFilters((prev) => ({ ...prev, [openFilterMenu.key]: 'ALL' }));
                  setOpenFilterMenu(null);
                }}
                className="text-[#6A1ED8] hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {openFilterMenu.key === 'formDate' && (
            <div className="px-3 py-1.5 mb-1 border-b border-slate-100">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-500">Pick Date</span>
                <input
                  type="date"
                  value={
                    columnFilters.formDate !== 'ALL' ? toIsoDateValue(columnFilters.formDate) : ''
                  }
                  onChange={(e) => {
                    const picked = e.target.value ? fromIsoToDisplayDate(e.target.value) : 'ALL';
                    setColumnFilters((prev) => ({ ...prev, formDate: picked }));
                    setOpenFilterMenu(null);
                  }}
                  className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#6A1ED8]"
                />
              </label>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto px-1">
            <button
              type="button"
              onClick={() => {
                setColumnFilters((prev) => ({ ...prev, [openFilterMenu.key]: 'ALL' }));
                setOpenFilterMenu(null);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-center justify-between transition-colors cursor-pointer ${
                columnFilters[openFilterMenu.key] === 'ALL'
                  ? 'bg-[#6A1ED8]/10 text-[#6A1ED8] font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>All Values</span>
              <span className="font-mono text-slate-400">{records.length}</span>
            </button>

            {uniqueColumnValues[openFilterMenu.key].map(({ value, count }) => {
              const displayLabel =
                openFilterMenu.key === 'amountFigure'
                  ? formatAmountNumber(value, true)
                  : value || '(Empty)';
              const active = columnFilters[openFilterMenu.key] === value;
              return (
                <button
                  key={value || '__empty'}
                  type="button"
                  onClick={() => {
                    setColumnFilters((prev) => ({ ...prev, [openFilterMenu.key]: value }));
                    setOpenFilterMenu(null);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6A1ED8]/10 text-[#6A1ED8] font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{displayLabel}</span>
                  <span className="font-mono text-slate-400 shrink-0">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
