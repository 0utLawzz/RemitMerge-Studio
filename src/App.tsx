import { useEffect, useMemo, useState } from 'react';
import { Scissors } from 'lucide-react';
import { DataWorkspace } from './components/DataWorkspace';
import { DispatchLabelsWorkspace } from './components/DispatchLabelsWorkspace';
import { FormMergeWorkspace } from './components/FormMergeWorkspace';
import { HalfA4LabelCard } from './components/HalfA4LabelSheet';
import { MergedFormSheet } from './components/MergedFormSheet';
import { RecordsArchiveWorkspace } from './components/RecordsArchiveWorkspace';
import {
  DEFAULT_BACK_IMAGE,
  DEFAULT_BATCH_DEFAULTS,
  DEFAULT_FIELD_PLACEMENTS,
  DEFAULT_FRONT_IMAGE,
  DEFAULT_LABEL_OPTIONS,
  DEFAULT_PRINT_OPTIONS,
  createInitialSampleRecords,
  parseNumericAmount,
} from './data/defaultData';
import {
  BatchDefaults,
  CustomBackgroundConfig,
  FieldPlacement,
  LabelOptions,
  PrintOptions,
  RemittanceRecord,
  SavedArchiveBatch,
  WorkspaceTab,
} from './types';
import { buildDispatchLabels } from './utils/labelGrouping';
import {
  downloadBytesAsFile,
  exportDispatchLabelsPdf,
  exportMergedFormsPdf,
} from './utils/pdfExporter';

const STORAGE_KEYS = {
  records: 'remitmerge_records_v1',
  defaults: 'remitmerge_defaults_v1',
  placements: 'remitmerge_placements_v1',
  printOptions: 'remitmerge_print_options_v1',
  labelOptions: 'remitmerge_label_options_v1',
  archives: 'remitmerge_archives_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('merge');

  const [records, setRecords] = useState<RemittanceRecord[]>(() =>
    loadJson(STORAGE_KEYS.records, createInitialSampleRecords())
  );
  const [activeRecordId, setActiveRecordId] = useState<string>(() => records[0]?.id ?? '');
  const [defaults, setDefaults] = useState<BatchDefaults>(() => {
    const saved = loadJson<Partial<BatchDefaults>>(STORAGE_KEYS.defaults, {});
    return {
      ...DEFAULT_BATCH_DEFAULTS,
      ...saved,
      authorizedPersonName: saved.authorizedPersonName ?? DEFAULT_BATCH_DEFAULTS.authorizedPersonName,
      authorizedPersonCnic: saved.authorizedPersonCnic ?? DEFAULT_BATCH_DEFAULTS.authorizedPersonCnic,
    };
  });
  const [placements, setPlacements] = useState<FieldPlacement[]>(() => {
    const saved = loadJson<FieldPlacement[]>(STORAGE_KEYS.placements, DEFAULT_FIELD_PLACEMENTS);
    const savedIds = new Set(saved.map((p) => p.id));
    const missing = DEFAULT_FIELD_PLACEMENTS.filter((d) => !savedIds.has(d.id));
    return missing.length > 0 ? [...saved, ...missing] : saved;
  });
  const [printOptions, setPrintOptions] = useState<PrintOptions>(() => {
    const saved = loadJson<Partial<PrintOptions>>(STORAGE_KEYS.printOptions, {});
    return {
      ...DEFAULT_PRINT_OPTIONS,
      ...saved,
      dateFormatDDMMMYYYY: saved.dateFormatDDMMMYYYY ?? true,
    };
  });
  const [labelOptions, setLabelOptions] = useState<LabelOptions>(() =>
    loadJson(STORAGE_KEYS.labelOptions, DEFAULT_LABEL_OPTIONS)
  );
  const [archives, setArchives] = useState<SavedArchiveBatch[]>(() =>
    loadJson(STORAGE_KEYS.archives, [])
  );

  const [customBg, setCustomBg] = useState<CustomBackgroundConfig>({
    frontImageUrl: null,
    frontPdfBytes: null,
    frontFileName: 'Meezan Bank Remittance Form (Default)',
    backImageUrl: null,
    backPdfBytes: null,
    backFileName: 'Meezan Bank Terms & Conditions Page 2',
  });

  const [printTarget, setPrintTarget] = useState<'forms' | 'labels'>('forms');
  const [isExporting, setIsExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Persist workspace state privately in localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
  }, [records]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.defaults, JSON.stringify(defaults));
  }, [defaults]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.placements, JSON.stringify(placements));
  }, [placements]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.printOptions, JSON.stringify(printOptions));
  }, [printOptions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.labelOptions, JSON.stringify(labelOptions));
  }, [labelOptions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.archives, JSON.stringify(archives));
  }, [archives]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3500);
  };

  const selectedRecords = useMemo(() => records.filter((r) => r.selected), [records]);

  const saveBatchToArchive = (status: SavedArchiveBatch['status']) => {
    const active = selectedRecords.length > 0 ? selectedRecords : records;
    if (active.length === 0) return;

    const branches = Array.from(new Set(active.map((r) => r.branch).filter(Boolean)));
    const totalAmount = active.reduce((sum, r) => sum + parseNumericAmount(r.amountFigure), 0);
    const stamp = new Date();
    const batch: SavedArchiveBatch = {
      id: `batch-${Date.now()}`,
      name: `Batch ${stamp.toISOString().slice(0, 10)} (${active.length} forms)`,
      createdAt: stamp.toISOString(),
      branchSummary: branches.join(', ') || 'Multiple Branches',
      recordCount: active.length,
      totalAmount,
      status,
      records: active.map((r) => ({ ...r })),
      defaults: { ...defaults },
    };

    setArchives((prev) => [batch, ...prev]);
    showToast(`Saved "${batch.name}" to Records`);
  };

  const handleExportFormsPdf = async () => {
    try {
      setIsExporting(true);
      const pdfBytes = await exportMergedFormsPdf({
        records,
        defaults,
        placements,
        printOptions,
        customBg,
      });
      const filename = `Remittance_Forms_Batch_${new Date().toISOString().slice(0, 10)}.pdf`;
      downloadBytesAsFile(pdfBytes, filename);
      saveBatchToArchive('Printed');
      showToast(`Exported ${selectedRecords.length} merged forms to ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportLabelsPdf = async () => {
    try {
      setIsExporting(true);
      const items = buildDispatchLabels(records, defaults, labelOptions);
      const pdfBytes = await exportDispatchLabelsPdf({ items, options: labelOptions });
      const filename = `Dispatch_Labels_HalfA4_${new Date().toISOString().slice(0, 10)}.pdf`;
      downloadBytesAsFile(pdfBytes, filename);
      saveBatchToArchive('Dispatched');
      showToast(`Exported ${items.length} Half-A4 dispatch labels to ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Label PDF export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintForms = () => {
    setPrintTarget('forms');
    saveBatchToArchive('Printed');
    setTimeout(() => window.print(), 80);
  };

  const handlePrintLabels = () => {
    setPrintTarget('labels');
    saveBatchToArchive('Dispatched');
    setTimeout(() => window.print(), 80);
  };

  const labelItems = useMemo(
    () => buildDispatchLabels(records, defaults, labelOptions),
    [records, defaults, labelOptions]
  );

  const labelPages = useMemo(() => {
    if (labelOptions.layoutMode === 'single-half-a4') {
      return labelItems.map((i) => [i]);
    }
    const pairs = [];
    for (let i = 0; i < labelItems.length; i += 2) {
      pairs.push(labelItems.slice(i, i + 2));
    }
    return pairs;
  }, [labelItems, labelOptions.layoutMode]);

  const primaryCta = () => {
    if (activeTab === 'labels') {
      return (
        <button
          type="button"
          disabled={selectedRecords.length === 0 || isExporting}
          onClick={handleExportLabelsPdf}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#7B1F4E] text-white hover:bg-[#65183f] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export Labels PDF
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={selectedRecords.length === 0 || isExporting}
        onClick={handleExportFormsPdf}
        className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#7B1F4E] text-white hover:bg-[#65183f] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Export Archive PDF
      </button>
    );
  };

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {/* Top Bar Contract: Brand wordmark — 4 single-line nav links — 1 primary CTA */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('merge');
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              RemitMerge Studio
            </a>

            <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
              {(
                [
                  { id: 'data', label: 'Data & Import' },
                  { id: 'merge', label: 'Form Merge' },
                  { id: 'labels', label: 'Dispatch Labels' },
                  { id: 'records', label: 'Saved Records' },
                ] as { id: WorkspaceTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[#7B1F4E] text-slate-900 font-semibold'
                        : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0">{primaryCta()}</div>
          </div>
        </header>

        {/* Active Workspace */}
        <main className="flex-1">
          {activeTab === 'data' && (
            <DataWorkspace
              records={records}
              onChangeRecords={(next) => {
                setRecords(next);
                if (!next.some((r) => r.id === activeRecordId) && next[0]) {
                  setActiveRecordId(next[0].id);
                }
              }}
              onPreviewRecord={(recId) => {
                setActiveRecordId(recId);
                setActiveTab('merge');
              }}
              onResetToSample={() => {
                const sample = createInitialSampleRecords();
                setRecords(sample);
                setActiveRecordId(sample[0].id);
                showToast('Restored 13 sample remittance records');
              }}
              onSaveToArchive={saveBatchToArchive}
            />
          )}

          {activeTab === 'merge' && (
            <FormMergeWorkspace
              records={records}
              activeRecordId={activeRecordId}
              onChangeActiveRecordId={setActiveRecordId}
              defaults={defaults}
              onChangeDefaults={setDefaults}
              placements={placements}
              onChangePlacements={setPlacements}
              printOptions={printOptions}
              onChangePrintOptions={setPrintOptions}
              customBg={customBg}
              onChangeCustomBg={setCustomBg}
              onExportPdf={handleExportFormsPdf}
              onPrintForms={handlePrintForms}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'labels' && (
            <DispatchLabelsWorkspace
              records={records}
              defaults={defaults}
              onChangeDefaults={setDefaults}
              labelOptions={labelOptions}
              onChangeLabelOptions={setLabelOptions}
              onExportLabelsPdf={handleExportLabelsPdf}
              onPrintLabels={handlePrintLabels}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'records' && (
            <RecordsArchiveWorkspace
              batches={archives}
              onLoadBatch={(batch) => {
                setRecords(batch.records);
                setDefaults(batch.defaults);
                if (batch.records[0]) setActiveRecordId(batch.records[0].id);
                setActiveTab('merge');
                showToast(`Loaded "${batch.name}" into workspace`);
              }}
              onUpdateStatus={(batchId, status) => {
                setArchives((prev) =>
                  prev.map((b) => (b.id === batchId ? { ...b, status } : b))
                );
              }}
              onDeleteBatch={(batchId) => {
                setArchives((prev) => prev.filter((b) => b.id !== batchId));
              }}
              onReExportBatchPdf={async (batch) => {
                try {
                  setIsExporting(true);
                  const bytes = await exportMergedFormsPdf({
                    records: batch.records,
                    defaults: batch.defaults,
                    placements,
                    printOptions,
                    customBg,
                  });
                  downloadBytesAsFile(
                    bytes,
                    `${batch.name.replace(/[^a-z0-9-_]+/gi, '_')}.pdf`
                  );
                  showToast(`Re-exported ${batch.name}`);
                } finally {
                  setIsExporting(false);
                }
              }}
              onSaveCurrentBatch={() => saveBatchToArchive('Prepared')}
            />
          )}
        </main>

        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg border border-slate-700">
            {toastMessage}
          </div>
        )}
      </div>

      {/* Dedicated @media print Root for Direct Browser Printing */}
      <div className="print-only-root">
        {printTarget === 'forms' &&
          selectedRecords.map((rec) => (
            <div key={`print-${rec.id}`}>
              <div className="print-page-a4">
                <MergedFormSheet
                  record={rec}
                  defaults={defaults}
                  placements={placements}
                  printOptions={printOptions}
                  backgroundUrl={customBg.frontImageUrl || DEFAULT_FRONT_IMAGE}
                />
              </div>
              {printOptions.includeBackPage && (
                <div className="print-page-a4">
                  <img
                    src={customBg.backImageUrl || DEFAULT_BACK_IMAGE}
                    alt="Terms and Conditions"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-fill"
                  />
                </div>
              )}
            </div>
          ))}

        {printTarget === 'labels' &&
          labelPages.map((pair, pIdx) => (
            <div
              key={`print-lbl-${pIdx}`}
              className={
                labelOptions.layoutMode === 'two-up-a4' ? 'print-page-a4' : 'print-page-half-a4'
              }
            >
              {pair[0] && <HalfA4LabelCard item={pair[0]} options={labelOptions} />}
              {labelOptions.layoutMode === 'two-up-a4' && labelOptions.showCutLine && (
                <div
                  className="absolute left-0 right-0 flex items-center px-3"
                  style={{ top: '148.5mm', transform: 'translateY(-50%)' }}
                >
                  <Scissors className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                  <div className="flex-1 border-t border-dashed border-slate-400" />
                </div>
              )}
              {labelOptions.layoutMode === 'two-up-a4' && pair[1] && (
                <HalfA4LabelCard item={pair[1]} options={labelOptions} />
              )}
            </div>
          ))}
      </div>
    </>
  );
}
