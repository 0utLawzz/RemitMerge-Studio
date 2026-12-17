import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  Printer,
  Scissors,
} from 'lucide-react';
import { BatchDefaults, LabelOptions, RemittanceRecord } from '../types';
import { buildDispatchLabels } from '../utils/labelGrouping';
import { HalfA4LabelCard } from './HalfA4LabelSheet';

interface DispatchLabelsWorkspaceProps {
  records: RemittanceRecord[];
  defaults: BatchDefaults;
  onChangeDefaults: (defaults: BatchDefaults) => void;
  labelOptions: LabelOptions;
  onChangeLabelOptions: (options: LabelOptions) => void;
  onExportLabelsPdf: () => Promise<void>;
  onPrintLabels: () => void;
  isExporting: boolean;
}

const PX_PER_MM = 96 / 25.4;

export const DispatchLabelsWorkspace: React.FC<DispatchLabelsWorkspaceProps> = ({
  records,
  defaults,
  onChangeDefaults,
  labelOptions,
  onChangeLabelOptions,
  onExportLabelsPdf,
  onPrintLabels,
  isExporting,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const zoom = 0.72;

  const labelItems = useMemo(
    () => buildDispatchLabels(records, defaults, labelOptions),
    [records, defaults, labelOptions]
  );

  const pages = useMemo(() => {
    if (labelOptions.layoutMode === 'single-half-a4') {
      return labelItems.map((item) => [item]);
    }
    const paired = [];
    for (let i = 0; i < labelItems.length; i += 2) {
      paired.push(labelItems.slice(i, i + 2));
    }
    return paired;
  }, [labelItems, labelOptions.layoutMode]);

  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const currentPair = pages[safePageIdx] ?? [];

  const pageHeightMm = labelOptions.layoutMode === 'two-up-a4' ? 297 : 148.5;

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-5 flex flex-col lg:flex-row gap-6 items-start">
      {/* Left/Center Scaled Half-A4 Preview */}
      <div className="flex-1 min-w-0 w-full space-y-3">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePageIdx <= 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous label page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-sm font-medium text-slate-900 whitespace-nowrap">
              Sheet <span className="font-mono">{pages.length === 0 ? 0 : safePageIdx + 1}</span> of{' '}
              <span className="font-mono">{pages.length}</span>
              <span className="mx-2 text-slate-300">|</span>
              <span className="text-xs text-slate-600">
                {labelItems.length} dispatch {labelItems.length === 1 ? 'label' : 'labels'} (Half-A4 · 210 × 148.5 mm)
              </span>
            </div>
            <button
              type="button"
              disabled={safePageIdx >= pages.length - 1}
              onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
              className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next label page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, layoutMode: 'two-up-a4' });
                  setPageIdx(0);
                }}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  labelOptions.layoutMode === 'two-up-a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                2 Labels / A4 Sheet
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, layoutMode: 'single-half-a4' });
                  setPageIdx(0);
                }}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  labelOptions.layoutMode === 'single-half-a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                1 Label / Half-A4 Paper
              </button>
            </div>
          </div>
        </div>

        <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-6 overflow-auto max-h-[calc(100vh-195px)] flex justify-center">
          {labelItems.length === 0 ? (
            <div className="py-20 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">No selected records for dispatch labels</p>
              <p className="text-xs text-slate-500">
                Select one or more rows in Data &amp; Import to generate Half-A4 dispatch slips.
              </p>
            </div>
          ) : (
            <div
              className="shadow-md border border-slate-300 bg-white shrink-0"
              style={{
                width: `${210 * PX_PER_MM * zoom}px`,
                height: `${pageHeightMm * PX_PER_MM * zoom}px`,
              }}
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  width: '210mm',
                  height: `${pageHeightMm}mm`,
                }}
                className="relative bg-white"
              >
                {currentPair[0] && <HalfA4LabelCard item={currentPair[0]} options={labelOptions} />}

                {labelOptions.layoutMode === 'two-up-a4' && labelOptions.showCutLine && (
                  <div
                    className="absolute left-0 right-0 flex items-center px-3 pointer-events-none"
                    style={{ top: '148.5mm', transform: 'translateY(-50%)' }}
                  >
                    <Scissors className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                  </div>
                )}

                {labelOptions.layoutMode === 'two-up-a4' && currentPair[1] && (
                  <HalfA4LabelCard item={currentPair[1]} options={labelOptions} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Rail Label Configuration */}
      <aside className="w-full lg:w-[390px] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Half-A4 Dispatch Label Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            210 × 148.5 mm standard half-A4 dispatch slips
          </p>
        </div>

        <div className="p-5 space-y-5 max-h-[calc(100vh-260px)] overflow-y-auto">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 block">Grouping Mode</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, groupingMode: 'per-record' });
                  setPageIdx(0);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  labelOptions.groupingMode === 'per-record'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Per Row (S#)
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, groupingMode: 'by-cheque' });
                  setPageIdx(0);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  labelOptions.groupingMode === 'by-cheque'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Group by Cheque
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              {labelOptions.groupingMode === 'by-cheque'
                ? 'Combines forms sharing the same Cheque No & Branch onto one dispatch slip.'
                : 'Creates one Half-A4 dispatch label for each selected row.'}
            </p>
          </div>

          <hr className="border-slate-200" />

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">Sender &amp; Recipient Details</h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Label Header Title</span>
              <input
                type="text"
                value={labelOptions.labelHeaderTitle}
                onChange={(e) =>
                  onChangeLabelOptions({ ...labelOptions, labelHeaderTitle: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#7B1F4E]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">
                Sender Name / Office (uses Account Title if set)
              </span>
              <input
                type="text"
                value={defaults.senderOfficeName}
                onChange={(e) =>
                  onChangeDefaults({ ...defaults, senderOfficeName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#7B1F4E]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Sender Address</span>
              <input
                type="text"
                value={defaults.senderAddress}
                onChange={(e) =>
                  onChangeDefaults({ ...defaults, senderAddress: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#7B1F4E]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Sender Phone</span>
                <input
                  type="text"
                  value={defaults.senderPhone}
                  onChange={(e) =>
                    onChangeDefaults({ ...defaults, senderPhone: e.target.value })
                  }
                  placeholder="051-xxxxxxx"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#7B1F4E]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Branch Attention</span>
                <input
                  type="text"
                  value={defaults.dispatchAttention}
                  onChange={(e) =>
                    onChangeDefaults({ ...defaults, dispatchAttention: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#7B1F4E]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Dispatch Remarks</span>
              <input
                type="text"
                value={defaults.dispatchRemarks}
                onChange={(e) =>
                  onChangeDefaults({ ...defaults, dispatchRemarks: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#7B1F4E]"
              />
            </label>
          </div>

          <hr className="border-slate-200" />

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Display Options</h3>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={labelOptions.showCutLine}
                onChange={(e) =>
                  onChangeLabelOptions({ ...labelOptions, showCutLine: e.target.checked })
                }
                className="accent-[#7B1F4E]"
              />
              Show center cut line (for 2-up A4 sheets)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={labelOptions.showAmountWords}
                onChange={(e) =>
                  onChangeLabelOptions({ ...labelOptions, showAmountWords: e.target.checked })
                }
                className="accent-[#7B1F4E]"
              />
              Include Amount in Words
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={labelOptions.showEnclosureChecklist}
                onChange={(e) =>
                  onChangeLabelOptions({
                    ...labelOptions,
                    showEnclosureChecklist: e.target.checked,
                  })
                }
                className="accent-[#7B1F4E]"
              />
              Include Enclosures Checklist
            </label>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
          <div className="text-xs text-slate-600 flex items-center justify-between">
            <span>Output pages:</span>
            <span className="font-mono font-semibold text-slate-900">
              {pages.length} {labelOptions.layoutMode === 'two-up-a4' ? 'A4 sheets' : 'Half-A4 pages'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={labelItems.length === 0 || isExporting}
              onClick={onExportLabelsPdf}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#7B1F4E] text-white hover:bg-[#65183f] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExporting ? <Download className="w-4 h-4 animate-bounce" /> : <FileDown className="w-4 h-4" />}
              {isExporting ? 'Generating...' : 'Export Labels PDF'}
            </button>
            <button
              type="button"
              disabled={labelItems.length === 0}
              onClick={onPrintLabels}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print Labels
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
