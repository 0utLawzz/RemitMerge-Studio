import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Move,
  Printer,
  ReceiptText,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_BACK_IMAGE,
  DEFAULT_FIELD_PLACEMENTS,
  DEFAULT_FRONT_IMAGE,
  formatAmountNumber,
} from '../data/defaultData';
import {
  BatchDefaults,
  CurrencyCode,
  CustomBackgroundConfig,
  CustomFontAsset,
  FieldPlacement,
  PrintOptions,
  RemittancePurpose,
  RemittanceRecord,
  TransactionMode,
} from '../types';
import { FontControlPanel } from './FontControlPanel';
import { MergedFormSheet } from './MergedFormSheet';

interface FormMergeWorkspaceProps {
  records: RemittanceRecord[];
  activeRecordId: string;
  onChangeActiveRecordId: (id: string) => void;
  defaults: BatchDefaults;
  onChangeDefaults: (defaults: BatchDefaults) => void;
  placements: FieldPlacement[];
  onChangePlacements: (placements: FieldPlacement[]) => void;
  printOptions: PrintOptions;
  onChangePrintOptions: (options: PrintOptions) => void;
  customBg: CustomBackgroundConfig;
  onChangeCustomBg: (bg: CustomBackgroundConfig) => void;
  customFonts: CustomFontAsset[];
  onUploadCustomFont: (file?: File, target?: 'form' | 'postal') => Promise<void>;
  onDeleteCustomFont: (fontId: string) => void;
  onOpenBankSlips: () => void;
  onExportPdf: () => Promise<void>;
  onPrintForms: () => void;
  isExporting: boolean;
}

type InspectorTab = 'defaults' | 'layout' | 'print';

const PX_PER_MM = 96 / 25.4;

export const FormMergeWorkspace: React.FC<FormMergeWorkspaceProps> = ({
  records,
  activeRecordId,
  onChangeActiveRecordId,
  defaults,
  onChangeDefaults,
  placements,
  onChangePlacements,
  printOptions,
  onChangePrintOptions,
  customBg,
  onChangeCustomBg,
  customFonts,
  onUploadCustomFont,
  onDeleteCustomFont,
  onOpenBankSlips,
  onExportPdf,
  onPrintForms,
  isExporting,
}) => {
  const activeCustomFont =
    printOptions.fontFamily === 'custom'
      ? customFonts.find((f) => f.id === printOptions.customFontId) ?? customFonts[0] ?? null
      : null;
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('defaults');
  const [zoom, setZoom] = useState<number>(0.78);
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const [activeFieldId, setActiveFieldId] = useState<string>('formDate');
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedRecords = useMemo(() => records.filter((r) => r.selected), [records]);
  const currentRecordIndex = useMemo(() => {
    const idx = records.findIndex((r) => r.id === activeRecordId);
    return idx >= 0 ? idx : 0;
  }, [records, activeRecordId]);

  const currentRecord = records[currentRecordIndex] ?? records[0];

  const activeField = useMemo(
    () => placements.find((p) => p.id === activeFieldId) ?? null,
    [placements, activeFieldId]
  );

  const updateFieldPlacement = (fieldId: string, patch: Partial<FieldPlacement>) => {
    onChangePlacements(
      placements.map((p) => (p.id === fieldId ? { ...p, ...patch } : p))
    );
  };

  const handleUploadCustomFront = async (file: File | undefined) => {
    if (!file) return;
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const buf = new Uint8Array(await file.arrayBuffer());
      onChangeCustomBg({
        ...customBg,
        frontPdfBytes: buf,
        frontFileName: file.name,
      });
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        onChangeCustomBg({
          ...customBg,
          frontImageUrl: String(reader.result),
          frontPdfBytes: null,
          frontFileName: file.name,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const modes: { id: TransactionMode; label: string }[] = [
    { id: 'PO', label: 'Payment Order (PO)' },
    { id: 'RTGS', label: 'RTGS (PRISM)' },
    { id: 'FTT', label: 'Foreign Remittance (FTT)' },
    { id: 'FDD', label: 'Foreign Demand Draft (FDD)' },
    { id: 'Other', label: 'Other' },
  ];

  const currencies: CurrencyCode[] = ['PKR', 'USD', 'GBP', 'EUR', 'AED', 'CAD', 'JPY', 'AUD', 'Other'];
  const purposes: { id: RemittancePurpose; label: string }[] = [
    { id: 'Education', label: 'Education' },
    { id: 'FamilySupport', label: 'Family Support' },
    { id: 'Medical', label: 'Medical' },
    { id: 'Other', label: 'Other (Specify)' },
  ];

  if (!currentRecord) {
    return (
      <div className="max-w-3xl mx-auto my-16 px-6 text-center space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">No Records Available to Preview</h2>
        <p className="text-sm text-slate-500">
          Switch to Data &amp; Import to load your CSV records first.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-5 flex flex-col lg:flex-row gap-6 items-start">
      {/* Left/Center Main Interactive A4 Canvas */}
      <div className="flex-1 min-w-0 w-full space-y-3">
        {/* Canvas Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentRecordIndex <= 0}
              onClick={() => onChangeActiveRecordId(records[currentRecordIndex - 1].id)}
              className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous record"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-sm font-medium text-slate-900 whitespace-nowrap">
              Record <span className="font-mono">{currentRecordIndex + 1}</span> of{' '}
              <span className="font-mono">{records.length}</span>
              <span className="mx-2 text-slate-300">|</span>
              <span className="font-mono text-xs text-slate-600">
                S# {currentRecord.serialNo} · {currentRecord.chequeNo} ·{' '}
                {formatAmountNumber(currentRecord.amountFigure, true)}
              </span>
            </div>
            <button
              type="button"
              disabled={currentRecordIndex >= records.length - 1}
              onClick={() => onChangeActiveRecordId(records[currentRecordIndex + 1].id)}
              className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next record"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => setPreviewSide('front')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  previewSide === 'front' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Page 1 (Front)
              </button>
              <button
                type="button"
                onClick={() => setPreviewSide('back')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  previewSide === 'back' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Page 2 (Terms)
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onChangePrintOptions({
                  ...printOptions,
                  includeBackground: !printOptions.includeBackground,
                })
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                printOptions.includeBackground
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
              title="Toggle form background on/off (turn off when printing onto pre-printed bank forms)"
            >
              {printOptions.includeBackground ? (
                <>
                  <Eye className="w-3.5 h-3.5" /> Form Background On
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Data Only (Pre-Printed)
                </>
              )}
            </button>

            <div className="flex items-center border border-slate-200 rounded-lg bg-white">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono text-slate-700 w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenBankSlips}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#6A1ED8]/40 hover:text-[#6A1ED8] transition-colors cursor-pointer whitespace-nowrap"
              title="Generate Half-A4 Bank Dispatch Slips for this document batch"
            >
              <ReceiptText className="w-3.5 h-3.5" />
              Bank Slips
            </button>
          </div>
        </div>

        {/* Scaled A4 Sheet Viewport */}
        <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-6 overflow-auto max-h-[calc(100vh-195px)] flex justify-center">
          {previewSide === 'front' ? (
            <div
              className="shadow-md border border-slate-300 bg-white shrink-0"
              style={{
                width: `${210 * PX_PER_MM * zoom}px`,
                height: `${297 * PX_PER_MM * zoom}px`,
              }}
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  width: '210mm',
                  height: '297mm',
                }}
              >
                <MergedFormSheet
                  record={currentRecord}
                  defaults={defaults}
                  placements={placements}
                  printOptions={printOptions}
                  customFont={activeCustomFont}
                  backgroundUrl={customBg.frontImageUrl || DEFAULT_FRONT_IMAGE}
                  interactive
                  activeFieldId={activeFieldId}
                  zoom={zoom}
                  onSelectField={setActiveFieldId}
                  onMoveField={(id, xMm, yMm) => updateFieldPlacement(id, { xMm, yMm })}
                />
              </div>
            </div>
          ) : (
            <div
              className="shadow-md border border-slate-300 bg-white shrink-0"
              style={{
                width: `${210 * PX_PER_MM * zoom}px`,
                height: `${297 * PX_PER_MM * zoom}px`,
              }}
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  width: '210mm',
                  height: '297mm',
                }}
              >
                <img
                  src={customBg.backImageUrl || DEFAULT_BACK_IMAGE}
                  alt="Remittance Application Form Page 2 Terms and Conditions"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-fill"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Rail Inspector (380px) */}
      <aside className="w-full lg:w-[390px] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Inspector Segmented Tabs */}
        <div className="p-2 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setInspectorTab('defaults')}
            className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              inspectorTab === 'defaults'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Form Details
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('layout')}
            className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              inspectorTab === 'layout'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Field Alignment
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('print')}
            className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              inspectorTab === 'print'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Print &amp; PDF
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[calc(100vh-245px)] overflow-y-auto">
          {inspectorTab === 'defaults' && (
            <>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Remittance Options (Batch Default)
                </h3>
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Mode of Transaction</span>
                    <select
                      value={defaults.modeOfTransaction}
                      onChange={(e) =>
                        onChangeDefaults({
                          ...defaults,
                          modeOfTransaction: e.target.value as TransactionMode,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-[#6A1ED8]"
                    >
                      {modes.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Currency</span>
                      <select
                        value={defaults.currency}
                        onChange={(e) =>
                          onChangeDefaults({
                            ...defaults,
                            currency: e.target.value as CurrencyCode,
                            accountCurrency: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-[#6A1ED8]"
                      >
                        {currencies.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Purpose</span>
                      <select
                        value={defaults.purpose}
                        onChange={(e) =>
                          onChangeDefaults({
                            ...defaults,
                            purpose: e.target.value as RemittancePurpose,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-[#6A1ED8]"
                      >
                        {purposes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {defaults.purpose === 'Other' && (
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">
                        Purpose Description
                      </span>
                      <input
                        type="text"
                        value={defaults.purposeOtherText}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, purposeOtherText: e.target.value })
                        }
                        placeholder="e.g. Official Remittance"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  )}
                </div>
              </div>

              <hr className="border-slate-200" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Applicant Details (Shared on All Forms)
                </h3>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">Account Title</span>
                  <input
                    type="text"
                    value={defaults.accountTitle}
                    onChange={(e) =>
                      onChangeDefaults({ ...defaults, accountTitle: e.target.value })
                    }
                    placeholder="Enter Applicant / Organization Account Title"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700">
                    Account Number (14 Digits — Auto-fills Boxes)
                  </span>
                  <input
                    type="text"
                    maxLength={14}
                    value={defaults.accountNumber14}
                    onChange={(e) =>
                      onChangeDefaults({
                        ...defaults,
                        accountNumber14: e.target.value.replace(/\D/g, '').slice(0, 14),
                      })
                    }
                    placeholder="03370101234567"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono tracking-wider focus:outline-none focus:border-[#6A1ED8]"
                  />
                </label>
              </div>

              <hr className="border-slate-200" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Beneficiary Details (Default)
                </h3>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Beneficiary Name</span>
                      <input
                        type="text"
                        value={defaults.beneficiaryName}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, beneficiaryName: e.target.value })
                        }
                        placeholder="Optional default"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Contact No</span>
                      <input
                        type="text"
                        value={defaults.beneficiaryContact}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, beneficiaryContact: e.target.value })
                        }
                        placeholder="03xx-xxxxxxx"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Address</span>
                    <input
                      type="text"
                      value={defaults.beneficiaryAddress}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, beneficiaryAddress: e.target.value })
                      }
                      placeholder="Street / Sector / Office"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">City</span>
                      <input
                        type="text"
                        value={defaults.beneficiaryCity}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, beneficiaryCity: e.target.value })
                        }
                        placeholder="Islamabad"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Country</span>
                      <input
                        type="text"
                        value={defaults.beneficiaryCountry}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, beneficiaryCountry: e.target.value })
                        }
                        placeholder="Pakistan"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">CNIC / Passport / ID</span>
                      <input
                        type="text"
                        value={defaults.beneficiaryId}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, beneficiaryId: e.target.value })
                        }
                        placeholder="61101-xxxxxxx-x"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-700">Beneficiary NTN / Reg</span>
                      <input
                        type="text"
                        value={defaults.companyNtn}
                        onChange={(e) =>
                          onChangeDefaults({ ...defaults, companyNtn: e.target.value })
                        }
                        placeholder="NTN / Reg Number"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Authority to Third Party to Collect (Permanent)
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Authorized Person</span>
                    <input
                      type="text"
                      value={defaults.authorizedPersonName}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, authorizedPersonName: e.target.value })
                      }
                      placeholder="Muhammad Nadeem"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Authorized CNIC</span>
                    <input
                      type="text"
                      value={defaults.authorizedPersonCnic}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, authorizedPersonCnic: e.target.value })
                      }
                      placeholder="37402-7362639-"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                </div>
              </div>
            </>
          )}

          {inspectorTab === 'layout' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-slate-400" />
                  Drag fields on the form or nudge below
                </p>
                <button
                  type="button"
                  onClick={() => onChangePlacements(DEFAULT_FIELD_PLACEMENTS)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6A1ED8] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Coordinates
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Select Field to Adjust</span>
                <select
                  value={activeFieldId}
                  onChange={(e) => setActiveFieldId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-[#6A1ED8]"
                >
                  {placements.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} {p.visible ? '' : '(Hidden)'}
                    </option>
                  ))}
                </select>
              </label>

              {activeField && (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {activeField.label}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeField.visible}
                        onChange={(e) =>
                          updateFieldPlacement(activeField.id, { visible: e.target.checked })
                        }
                        className="accent-[#6A1ED8]"
                      />
                      Visible
                    </label>
                  </div>

                  {!activeField.isCheckmark && (
                    <div className="grid grid-cols-3 gap-2">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-600">X (mm)</span>
                        <input
                          type="number"
                          step="0.2"
                          value={activeField.xMm}
                          onChange={(e) =>
                            updateFieldPlacement(activeField.id, {
                              xMm: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-600">Y (mm)</span>
                        <input
                          type="number"
                          step="0.2"
                          value={activeField.yMm}
                          onChange={(e) =>
                            updateFieldPlacement(activeField.id, {
                              yMm: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-600">Size (pt)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={6}
                          max={16}
                          value={activeField.fontSizePt}
                          onChange={(e) =>
                            updateFieldPlacement(activeField.id, {
                              fontSizePt: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                      </label>
                    </div>
                  )}

                  {activeField.id === 'accountNumber14' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-600">Box Pitch (mm)</span>
                        <input
                          type="number"
                          step="0.05"
                          value={activeField.boxPitchMm ?? 4.02}
                          onChange={(e) =>
                            updateFieldPlacement(activeField.id, {
                              boxPitchMm: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-600">4-Digit Gap (mm)</span>
                        <input
                          type="number"
                          step="0.05"
                          value={activeField.boxGapMm ?? 1.75}
                          onChange={(e) =>
                            updateFieldPlacement(activeField.id, {
                              boxGapMm: Number(e.target.value),
                            })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              <hr className="border-slate-200" />

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Global Printer Margin Shift
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-700">Horizontal Shift (mm)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={printOptions.globalOffsetXMm}
                      onChange={(e) =>
                        onChangePrintOptions({
                          ...printOptions,
                          globalOffsetXMm: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-700">Vertical Shift (mm)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={printOptions.globalOffsetYMm}
                      onChange={(e) =>
                        onChangePrintOptions({
                          ...printOptions,
                          globalOffsetYMm: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {inspectorTab === 'print' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500">Output &amp; Paper Layers</h3>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printOptions.includeBackground}
                    onChange={(e) =>
                      onChangePrintOptions({
                        ...printOptions,
                        includeBackground: e.target.checked,
                      })
                    }
                    className="mt-0.5 accent-[#6A1ED8]"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Include Form Background
                    </div>
                    <div className="text-xs text-slate-500">
                      Prints the Meezan Remittance Form underneath merged fields. Turn off when using pre-printed paper.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printOptions.includeBackPage}
                    onChange={(e) =>
                      onChangePrintOptions({
                        ...printOptions,
                        includeBackPage: e.target.checked,
                      })
                    }
                    className="mt-0.5 accent-[#6A1ED8]"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Include Page 2 (Terms &amp; Conditions)
                    </div>
                    <div className="text-xs text-slate-500">
                      Appends the official Page 2 Terms &amp; Conditions after each form for duplex printing or full PDF archiving.
                    </div>
                  </div>
                </label>
              </div>

              <hr className="border-slate-200" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">Typography &amp; Text Formatting</h3>

                <FontControlPanel
                  label="Form Font Family"
                  fontFamily={printOptions.fontFamily ?? 'helvetica'}
                  customFontId={printOptions.customFontId ?? null}
                  customFonts={customFonts}
                  onChangeFont={(family, fontId) =>
                    onChangePrintOptions({
                      ...printOptions,
                      fontFamily: family,
                      customFontId: fontId,
                    })
                  }
                  onUploadCustomFont={(file) => onUploadCustomFont(file, 'form')}
                  onDeleteCustomFont={onDeleteCustomFont}
                />

                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Global Font Size Scale</span>
                    <span className="inline-flex items-center gap-2 font-mono text-slate-600 tabular-nums">
                      {Math.round((printOptions.fontScale ?? 1) * 100)}%
                      {(printOptions.fontScale ?? 1) !== 1 && (
                        <button
                          type="button"
                          onClick={() => onChangePrintOptions({ ...printOptions, fontScale: 1 })}
                          className="text-[11px] font-sans font-medium text-[#6A1ED8] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    value={printOptions.fontScale ?? 1}
                    onChange={(e) =>
                      onChangePrintOptions({
                        ...printOptions,
                        fontScale: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#6A1ED8] cursor-pointer"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Ink Color</span>
                    <select
                      value={printOptions.textColor}
                      onChange={(e) =>
                        onChangePrintOptions({
                          ...printOptions,
                          textColor: e.target.value as PrintOptions['textColor'],
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="#0F172A">Dark Slate</option>
                      <option value="#000000">Pure Black</option>
                      <option value="#1E3A8A">Official Navy Ink</option>
                    </select>
                  </label>
                  <div className="flex flex-col justify-end gap-1.5 pb-1">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.boldText}
                        onChange={(e) =>
                          onChangePrintOptions({ ...printOptions, boldText: e.target.checked })
                        }
                        className="accent-[#6A1ED8]"
                      />
                      Bold Text
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.formatAmountsWithCommas}
                        onChange={(e) =>
                          onChangePrintOptions({
                            ...printOptions,
                            formatAmountsWithCommas: e.target.checked,
                          })
                        }
                        className="accent-[#6A1ED8]"
                      />
                      Format 18,000/-
                    </label>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printOptions.uppercaseText}
                      onChange={(e) =>
                        onChangePrintOptions({ ...printOptions, uppercaseText: e.target.checked })
                      }
                      className="accent-[#6A1ED8]"
                    />
                    Force BLOCK LETTERS (as requested on form)
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printOptions.dateFormatDDMMMYYYY}
                      onChange={(e) =>
                        onChangePrintOptions({
                          ...printOptions,
                          dateFormatDDMMMYYYY: e.target.checked,
                        })
                      }
                      className="accent-[#6A1ED8]"
                    />
                    Format Top Date as DD-MMM-YYYY (e.g. 08-Sep-2026)
                  </label>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500">Custom Form Background</h3>
                <p className="text-xs text-slate-500">
                  Active template: <span className="font-medium text-slate-800">{customBg.frontFileName}</span>
                </p>
                <input
                  ref={bgFileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadCustomFront(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => bgFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Swap Form PDF / Image
                  </button>
                  {customBg.frontImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCustomBg({
                          ...customBg,
                          frontImageUrl: null,
                          frontPdfBytes: null,
                          frontFileName: 'Meezan Bank Remittance Form (Default)',
                        })
                      }
                      className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Use Default
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Export & Print Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
          <div className="text-xs text-slate-600 flex items-center justify-between">
            <span>Selected forms in batch:</span>
            <span className="font-mono font-semibold text-slate-900">
              {selectedRecords.length} {printOptions.includeBackPage ? '× 2 pages' : 'pages'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={selectedRecords.length === 0 || isExporting}
              onClick={onExportPdf}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExporting ? <Download className="w-4 h-4 animate-bounce" /> : <FileDown className="w-4 h-4" />}
              {isExporting ? 'Generating...' : 'Export Archive PDF'}
            </button>
            <button
              type="button"
              disabled={selectedRecords.length === 0}
              onClick={onPrintForms}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print Forms
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
