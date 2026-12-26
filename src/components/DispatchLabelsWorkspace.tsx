import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  History,
  ImagePlus,
  Plus,
  Printer,
  RotateCcw,
  Scissors,
  Search,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { BRANDEX_LOGOS, DEFAULT_LABEL_OPTIONS } from '../data/defaultData';
import {
  AccountTagStyle,
  BatchDefaults,
  BrandexLogoKey,
  ClientRibbonColor,
  CustomFontAsset,
  LabelOptions,
  PostalBottomImage,
  PostalBottomStripMode,
  PostalRecipient,
  PostalTagHistoryEntry,
  RemittanceRecord,
  SavedAccountTag,
} from '../types';
import { buildDispatchLabels } from '../utils/labelGrouping';
import { FontControlPanel } from './FontControlPanel';
import { HalfA4LabelCard } from './HalfA4LabelSheet';

interface DispatchLabelsWorkspaceProps {
  mode: 'postal' | 'bank-slip';
  records: RemittanceRecord[];
  defaults: BatchDefaults;
  onChangeDefaults: (defaults: BatchDefaults) => void;
  labelOptions: LabelOptions;
  onChangeLabelOptions: (options: LabelOptions) => void;
  postalRecipients: PostalRecipient[];
  onChangePostalRecipients: (recipients: PostalRecipient[]) => void;
  postalHistory: PostalTagHistoryEntry[];
  onSavePostalHistory: () => void;
  onRestorePostalHistory: (entry: PostalTagHistoryEntry) => void;
  onDeletePostalHistory: (id: string) => void;
  savedAccountTags: SavedAccountTag[];
  onChangeSavedAccountTags: (tags: SavedAccountTag[]) => void;
  customFonts: CustomFontAsset[];
  onUploadCustomFont: (file?: File, target?: 'form' | 'postal') => Promise<void>;
  onDeleteCustomFont: (fontId: string) => void;
  onExportLabelsPdf: () => Promise<void>;
  onPrintLabels: () => void;
  onBack?: () => void;
  isExporting: boolean;
}

const PX_PER_MM = 96 / 25.4;

export const DispatchLabelsWorkspace: React.FC<DispatchLabelsWorkspaceProps> = ({
  mode,
  records,
  defaults,
  onChangeDefaults,
  labelOptions,
  onChangeLabelOptions,
  postalRecipients,
  onChangePostalRecipients,
  postalHistory,
  onSavePostalHistory,
  onRestorePostalHistory,
  onDeletePostalHistory,
  savedAccountTags,
  onChangeSavedAccountTags,
  customFonts,
  onUploadCustomFont,
  onDeleteCustomFont,
  onExportLabelsPdf,
  onPrintLabels,
  onBack,
  isExporting,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [recipientSearch, setRecipientSearch] = useState('');
  const [accountSavedFlash, setAccountSavedFlash] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bottomImagesInputRef = useRef<HTMLInputElement>(null);
  const zoom = 0.72;

  const effectiveOptions: LabelOptions = useMemo(
    () => ({
      ...labelOptions,
      labelStyle: mode === 'postal' ? 'postal-tag' : 'bank-slip',
      postalSource: mode === 'postal' ? 'custom' : 'records',
    }),
    [labelOptions, mode]
  );

  const activeCustomFont =
    effectiveOptions.fontFamily === 'custom'
      ? customFonts.find((f) => f.id === effectiveOptions.customFontId) ?? customFonts[0] ?? null
      : null;

  const labelItems = useMemo(
    () => buildDispatchLabels(records, defaults, effectiveOptions, postalRecipients),
    [records, defaults, effectiveOptions, postalRecipients]
  );

  const pages = useMemo(() => {
    if (effectiveOptions.layoutMode === 'single-half-a4') {
      return labelItems.map((item) => [item]);
    }
    const paired = [];
    for (let i = 0; i < labelItems.length; i += 2) {
      paired.push(labelItems.slice(i, i + 2));
    }
    return paired;
  }, [labelItems, effectiveOptions.layoutMode]);

  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const currentPair = pages[safePageIdx] ?? [];
  const pageHeightMm = effectiveOptions.layoutMode === 'two-up-a4' ? 297 : 148.5;

  const addPostalRecipient = () => {
    const newRec: PostalRecipient = {
      id: `postal-${Date.now()}`,
      name: '',
      address: '',
      city: '',
      phone: '',
      selected: true,
    };
    onChangePostalRecipients([...postalRecipients, newRec]);
    setRecipientSearch('');
  };

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    return postalRecipients
      .map((rec, index) => ({ rec, index }))
      .filter(({ rec }) => {
        if (!q) return true;
        return (
          rec.name.toLowerCase().includes(q) ||
          rec.address.toLowerCase().includes(q) ||
          rec.city.toLowerCase().includes(q) ||
          rec.phone.toLowerCase().includes(q)
        );
      });
  }, [postalRecipients, recipientSearch]);

  const updatePostalRecipient = (id: string, patch: Partial<PostalRecipient>) => {
    onChangePostalRecipients(
      postalRecipients.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const removePostalRecipient = (id: string) => {
    onChangePostalRecipients(postalRecipients.filter((r) => r.id !== id));
  };

  const handleUploadCustomLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChangeLabelOptions({
        ...labelOptions,
        customLogoDataUrl: String(reader.result),
        customLogoName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const compressThumbnailFile = async (file: File): Promise<PostalBottomImage | null> => {
    if (!file.type.startsWith('image/')) return null;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Load failed'));
        el.src = dataUrl;
      });

      const maxDim = 240;
      const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 120) * ratio));
      const h = Math.max(1, Math.round((img.naturalHeight || 120) * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, w, h);
      const output = file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88);
      return {
        id: `bimg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        dataUrl: output,
      };
    } catch {
      return null;
    }
  };

  const handleUploadBottomImages = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const results = await Promise.all(files.map(compressThumbnailFile));
    const added = results.filter((item): item is PostalBottomImage => Boolean(item));
    if (added.length === 0) return;
    onChangeLabelOptions({
      ...labelOptions,
      showPostalBottomStrip: true,
      postalBottomImages: [...(labelOptions.postalBottomImages ?? []), ...added],
    });
  };

  const removeBottomImage = (id: string) => {
    onChangeLabelOptions({
      ...labelOptions,
      postalBottomImages: (labelOptions.postalBottomImages ?? []).filter((img) => img.id !== id),
    });
  };

  const resetPostalTypography = () => {
    onChangeLabelOptions({
      ...labelOptions,
      postalFontScale: DEFAULT_LABEL_OPTIONS.postalFontScale,
      postalNameSizePt: DEFAULT_LABEL_OPTIONS.postalNameSizePt,
      postalAddressSizePt: DEFAULT_LABEL_OPTIONS.postalAddressSizePt,
      postalCitySizePt: DEFAULT_LABEL_OPTIONS.postalCitySizePt,
      postalSenderSizePt: DEFAULT_LABEL_OPTIONS.postalSenderSizePt,
      postalPhoneSizePt: DEFAULT_LABEL_OPTIONS.postalPhoneSizePt,
    });
  };

  const handleSaveAccountTag = () => {
    const accountNumber = (labelOptions.accountTagNumber ?? '').trim();
    if (!accountNumber) return;
    const label = (labelOptions.accountTagLabel ?? 'A/C NO.').trim() || 'A/C NO.';
    const accountTitle = (labelOptions.accountTagTitle ?? '').trim();

    const existingIdx = savedAccountTags.findIndex(
      (t) => t.accountNumber.trim().toLowerCase() === accountNumber.toLowerCase()
    );
    if (existingIdx >= 0) {
      const updated = savedAccountTags.map((t, idx) =>
        idx === existingIdx ? { ...t, label, accountNumber, accountTitle } : t
      );
      onChangeSavedAccountTags(updated);
    } else {
      onChangeSavedAccountTags([
        {
          id: `acct-${Date.now()}`,
          label,
          accountNumber,
          accountTitle,
        },
        ...savedAccountTags,
      ]);
    }
    setAccountSavedFlash(true);
    setTimeout(() => setAccountSavedFlash(false), 1800);
  };

  const handleApplySavedAccount = (tag: SavedAccountTag) => {
    onChangeLabelOptions({
      ...labelOptions,
      showAccountTag: true,
      accountTagLabel: tag.label,
      accountTagNumber: tag.accountNumber,
      accountTagTitle: tag.accountTitle ?? '',
    });
  };

  const handleDeleteSavedAccount = (id: string) => {
    onChangeSavedAccountTags(savedAccountTags.filter((t) => t.id !== id));
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-5 space-y-4">
      {/* Contextual Header distinguishing Standalone Postal Mail Tags from Bank Dispatch Slips */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#6A1ED8] mb-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {mode === 'postal' ? 'Back to Welcome' : 'Back to Form Merge'}
            </button>
          )}
          <h1 className="font-serif-brand text-2xl font-bold tracking-tight text-[#270A54]">
            {mode === 'postal' ? 'Postal Mail Tags' : 'Bank Remittance Dispatch Slips'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {mode === 'postal'
              ? 'Standalone Half-A4 courier address tag printer (separate from remittance document generation) · 210 × 148.5 mm'
              : 'Half-A4 remittance instrument dispatch slips linked to your selected CSV batch · 210 × 148.5 mm'}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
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
                  {labelItems.length} {mode === 'postal' ? 'postal' : 'dispatch'}{' '}
                  {labelItems.length === 1 ? 'tag' : 'tags'} (Half-A4)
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

            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, layoutMode: 'two-up-a4' });
                  setPageIdx(0);
                }}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveOptions.layoutMode === 'two-up-a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                2 Tags / A4
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLabelOptions({ ...labelOptions, layoutMode: 'single-half-a4' });
                  setPageIdx(0);
                }}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  effectiveOptions.layoutMode === 'single-half-a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                1 Tag / Half-A4
              </button>
            </div>
          </div>

          <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-6 overflow-auto max-h-[calc(100vh-245px)] flex justify-center">
            {labelItems.length === 0 ? (
              <div className="py-20 text-center space-y-2">
                <p className="text-sm font-medium text-slate-800">No active tags to preview</p>
                <p className="text-xs text-slate-500">
                  {mode === 'postal' && effectiveOptions.postalSource === 'custom'
                    ? 'Select or add a postal recipient in the right panel.'
                    : 'Select one or more rows in Data & Import to generate Half-A4 slips.'}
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
                  {currentPair[0] && (
                    <HalfA4LabelCard
                      item={currentPair[0]}
                      options={effectiveOptions}
                      customFont={activeCustomFont}
                    />
                  )}

                  {effectiveOptions.layoutMode === 'two-up-a4' && effectiveOptions.showCutLine && (
                    <div
                      className="absolute left-0 right-0 flex items-center px-3 pointer-events-none"
                      style={{ top: '148.5mm', transform: 'translateY(-50%)' }}
                    >
                      <Scissors className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                      <div className="flex-1 border-t border-dashed border-slate-400" />
                    </div>
                  )}

                  {effectiveOptions.layoutMode === 'two-up-a4' && currentPair[1] && (
                    <HalfA4LabelCard
                      item={currentPair[1]}
                      options={effectiveOptions}
                      customFont={activeCustomFont}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Rail Configuration */}
        <aside className="w-full lg:w-[410px] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              {mode === 'postal' ? 'Postal Tag Settings' : 'Bank Dispatch Slip Settings'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              210 × 148.5 mm Half-A4 · Brandex Law Associates
            </p>
          </div>

          <div className="p-5 space-y-5 max-h-[calc(100vh-310px)] overflow-y-auto">
            {mode === 'postal' ? (
              <>
                {/* Folded Pointed Ribbon for Client Name / Code */}
                <div className="space-y-3 p-3.5 rounded-xl border border-[#FB5902]/35 bg-[#FFF8F4]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#270A54]">
                      Client Name / Code Ribbon
                    </h3>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={Boolean(labelOptions.showClientRibbon)}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            showClientRibbon: e.target.checked,
                          })
                        }
                        className="accent-[#FB5902]"
                      />
                      Show Ribbon
                    </label>
                  </div>

                  <input
                    type="text"
                    value={labelOptions.clientRibbonText ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeLabelOptions({
                        ...labelOptions,
                        clientRibbonText: val,
                        showClientRibbon: val.trim().length > 0 ? true : false,
                      });
                    }}
                    placeholder="e.g. CLIENT: ABC-1042 or BRANDEX VIP"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold uppercase text-[#270A54] focus:outline-none focus:border-[#FB5902]"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-600">Ribbon Color</span>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'orange', label: 'Orange', bg: '#FB5902' },
                          { id: 'purple', label: 'Purple', bg: '#6A1ED8' },
                          { id: 'red', label: 'Red', bg: '#E31E24' },
                          { id: 'gold', label: 'Gold', bg: '#E6B74E' },
                        ] as { id: ClientRibbonColor; label: string; bg: string }[]
                      ).map((swatch) => {
                        const selected = (labelOptions.clientRibbonColor ?? 'orange') === swatch.id;
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            title={swatch.label}
                            onClick={() =>
                              onChangeLabelOptions({
                                ...labelOptions,
                                clientRibbonColor: swatch.id,
                                showClientRibbon:
                                  Boolean((labelOptions.clientRibbonText ?? '').trim()) ||
                                  Boolean(labelOptions.showClientRibbon),
                              })
                            }
                            style={{ backgroundColor: swatch.bg }}
                            className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                              selected ? 'ring-2 ring-offset-1 ring-[#270A54] scale-105' : 'opacity-80 hover:opacity-100'
                            }`}
                            aria-label={`${swatch.label} ribbon color`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* High-Visibility Fixed 22mm Enclosed Items Footer */}
                <div className="space-y-3 p-3.5 rounded-xl border border-[#6A1ED8]/30 bg-[#F4EEFD]/60">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#270A54]">
                      Enclosed Items Footer (Fixed 22mm)
                    </h3>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={Boolean(labelOptions.showPostalBottomStrip)}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            showPostalBottomStrip: e.target.checked,
                          })
                        }
                        className="accent-[#6A1ED8]"
                      />
                      Show on Tag
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-200/70 rounded-lg text-[11px] font-medium">
                    {(
                      [
                        { id: 'text', label: 'Text Only' },
                        { id: 'images', label: 'Thumbnails' },
                        { id: 'both', label: 'Both' },
                      ] as { id: PostalBottomStripMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalBottomMode: opt.id,
                            showPostalBottomStrip: true,
                          })
                        }
                        className={`py-1 px-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          (labelOptions.postalBottomMode ?? 'both') === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {((labelOptions.postalBottomMode ?? 'both') === 'text' ||
                    (labelOptions.postalBottomMode ?? 'both') === 'both') && (
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-slate-700">
                        Bottom Note / Link Text
                      </span>
                      <input
                        type="text"
                        value={labelOptions.postalBottomText ?? ''}
                        onChange={(e) => {
                          const nextText = e.target.value;
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalBottomText: nextText,
                            showPostalBottomStrip:
                              nextText.trim().length > 0
                                ? true
                                : (labelOptions.postalBottomImages ?? []).length > 0
                                  ? labelOptions.showPostalBottomStrip
                                  : false,
                          });
                        }}
                        placeholder="e.g. www.brandex.pk · Handle With Care"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  )}

                  {((labelOptions.postalBottomMode ?? 'both') === 'images' ||
                    (labelOptions.postalBottomMode ?? 'both') === 'both') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-700">
                          Thumbnail Images ({(labelOptions.postalBottomImages ?? []).length})
                        </span>
                        <div className="flex items-center gap-2">
                          {(labelOptions.postalBottomImages ?? []).length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeLabelOptions({
                                  ...labelOptions,
                                  postalBottomImages: [],
                                })
                              }
                              className="text-[11px] text-slate-500 hover:text-red-600 cursor-pointer"
                            >
                              Clear All
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => bottomImagesInputRef.current?.click()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6A1ED8] hover:underline cursor-pointer"
                          >
                            <ImagePlus className="w-3.5 h-3.5" /> Add Images
                          </button>
                        </div>
                      </div>

                      <input
                        ref={bottomImagesInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadBottomImages(e.target.files);
                          e.target.value = '';
                        }}
                      />

                      {(labelOptions.postalBottomImages ?? []).length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {(labelOptions.postalBottomImages ?? []).map((img) => (
                            <div
                              key={img.id}
                              className="relative group w-12 h-11 rounded-md border border-slate-300 bg-white p-0.5 flex items-center justify-center overflow-hidden"
                              title={img.name}
                            >
                              <img
                                src={img.dataUrl}
                                alt={img.name}
                                referrerPolicy="no-referrer"
                                className="max-w-full max-h-full object-contain"
                              />
                              <button
                                type="button"
                                onClick={() => removeBottomImage(img.id)}
                                aria-label={`Remove ${img.name}`}
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-900/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => bottomImagesInputRef.current?.click()}
                          className="w-full py-2.5 rounded-md border border-dashed border-slate-300 bg-white text-[11px] text-slate-500 hover:border-[#6A1ED8]/50 hover:text-[#6A1ED8] transition-colors cursor-pointer"
                        >
                          Upload one or multiple images (PNG, JPG, WebP)
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-slate-600 leading-snug">
                    Enlarged 22 mm strip with 16 mm thumbnails &amp; bold list text so enclosed items stay clearly readable on every tag.
                  </p>
                </div>

                {/* Account Number Tag (Label or Ribbon) with Save for Reuse */}
                <div className="space-y-3 p-3.5 rounded-xl border border-[#FB5902]/45 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#270A54]">
                      Account Number Tag
                    </h3>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={Boolean(labelOptions.showAccountTag)}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            showAccountTag: e.target.checked,
                          })
                        }
                        className="accent-[#6A1ED8]"
                      />
                      Show on Tag
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-lg text-[11px] font-medium">
                    {(
                      [
                        { id: 'label', label: 'Label Badge' },
                        { id: 'ribbon', label: 'Full Ribbon' },
                      ] as { id: AccountTagStyle; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            accountTagStyle: opt.id,
                            showAccountTag:
                              Boolean((labelOptions.accountTagNumber ?? '').trim()) ||
                              Boolean(labelOptions.showAccountTag),
                          })
                        }
                        className={`py-1 px-2 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          (labelOptions.accountTagStyle ?? 'ribbon') === opt.id
                            ? 'bg-white text-[#270A54] shadow-xs font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <label className="col-span-2 block space-y-1">
                      <span className="text-[11px] font-medium text-slate-700">Tag Label</span>
                      <input
                        type="text"
                        value={labelOptions.accountTagLabel ?? 'A/C NO.'}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            accountTagLabel: e.target.value,
                          })
                        }
                        placeholder="A/C NO."
                        className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                    <label className="col-span-3 block space-y-1">
                      <span className="text-[11px] font-medium text-slate-700">Account Number</span>
                      <input
                        type="text"
                        value={labelOptions.accountTagNumber ?? ''}
                        onChange={(e) => {
                          const nextNum = e.target.value;
                          onChangeLabelOptions({
                            ...labelOptions,
                            accountTagNumber: nextNum,
                            showAccountTag: nextNum.trim().length > 0 ? true : false,
                          });
                        }}
                        placeholder="0102-0105123456"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-semibold text-[#270A54] focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-slate-700">
                      Bank / Account Title (Optional)
                    </span>
                    <input
                      type="text"
                      value={labelOptions.accountTagTitle ?? ''}
                      onChange={(e) =>
                        onChangeLabelOptions({
                          ...labelOptions,
                          accountTagTitle: e.target.value,
                        })
                      }
                      placeholder="e.g. Meezan Bank · Brandex Law"
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!(labelOptions.accountTagNumber ?? '').trim()}
                      onClick={handleSaveAccountTag}
                      className="inline-flex items-center justify-center gap-1.5 flex-1 px-3 py-1.5 rounded-md bg-[#6A1ED8] text-white text-[11px] font-semibold hover:bg-[#5212B5] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {accountSavedFlash ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Saved for Reuse
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" /> Save Account Tag
                        </>
                      )}
                    </button>
                    {defaults.accountNumber14 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            showAccountTag: true,
                            accountTagLabel: 'MEEZAN A/C',
                            accountTagNumber: defaults.accountNumber14,
                            accountTagTitle: defaults.accountTitle || '',
                          })
                        }
                        className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                        title="Fill from Form Merge default account"
                      >
                        Use Default
                      </button>
                    )}
                  </div>

                  {savedAccountTags.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-100">
                      <div className="text-[11px] font-semibold text-slate-500">
                        Saved Accounts ({savedAccountTags.length})
                      </div>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                        {savedAccountTags.map((tag) => {
                          const isActive =
                            Boolean(labelOptions.showAccountTag) &&
                            (labelOptions.accountTagNumber ?? '').trim() === tag.accountNumber.trim();
                          return (
                            <div
                              key={tag.id}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-colors ${
                                isActive
                                  ? 'border-[#6A1ED8] bg-[#F7F5FB]'
                                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleApplySavedAccount(tag)}
                                className="flex-1 min-w-0 text-left cursor-pointer"
                                title="Click to apply to tag"
                              >
                                <div className="flex items-center gap-1.5 leading-tight">
                                  <span className="text-[10px] font-bold uppercase text-[#6A1ED8] shrink-0">
                                    {tag.label}
                                  </span>
                                  <span className="font-mono text-[11px] font-semibold text-[#270A54] truncate">
                                    {tag.accountNumber}
                                  </span>
                                </div>
                                {tag.accountTitle && (
                                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                    {tag.accountTitle}
                                  </div>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSavedAccount(tag.id)}
                                aria-label={`Delete saved account ${tag.accountNumber}`}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                                title="Remove saved account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Logo Selection + Custom Logo Upload */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      FROM Logo (Preset or Custom)
                    </span>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6A1ED8] hover:underline cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Upload Logo
                    </button>
                  </div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadCustomLogo(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />

                  {labelOptions.customLogoDataUrl && (
                    <div className="p-2 rounded-lg border border-[#6A1ED8] bg-[#6A1ED8]/5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={labelOptions.customLogoDataUrl}
                          alt="Custom Logo"
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-contain rounded bg-white p-0.5 border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {labelOptions.customLogoName || 'Custom Logo'}
                          </div>
                          <div className="text-[11px] text-[#6A1ED8]">Active custom logo</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            customLogoDataUrl: null,
                            customLogoName: null,
                          })
                        }
                        className="p-1 text-slate-500 hover:text-red-600 cursor-pointer shrink-0"
                        title="Remove custom logo"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(BRANDEX_LOGOS) as BrandexLogoKey[]).map((key) => {
                      const active = !labelOptions.customLogoDataUrl && labelOptions.brandexLogo === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            onChangeLabelOptions({
                              ...labelOptions,
                              brandexLogo: key,
                              customLogoDataUrl: null,
                              customLogoName: null,
                            })
                          }
                          className={`p-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                            active
                              ? 'border-[#6A1ED8] bg-[#6A1ED8]/5 ring-1 ring-[#6A1ED8]'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <img
                            src={BRANDEX_LOGOS[key].src}
                            alt={BRANDEX_LOGOS[key].label}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 object-contain shrink-0 rounded"
                          />
                          <span className="text-[11px] font-medium text-slate-800 leading-tight line-clamp-2">
                            {BRANDEX_LOGOS[key].label.replace('Brandex ', '')}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={labelOptions.showLogoInFromField ?? true}
                      onChange={(e) =>
                        onChangeLabelOptions({
                          ...labelOptions,
                          showLogoInFromField: e.target.checked,
                        })
                      }
                      className="accent-[#6A1ED8]"
                    />
                    Also show logo inside FROM address block
                  </label>
                </div>

                <hr className="border-slate-200" />

                {/* Postal Tag History (auto-saved on Export/Print + manual Save) */}
                <div className="space-y-2.5 p-3.5 rounded-xl border border-[#6A1ED8]/20 bg-[#F7F5FB]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#270A54] inline-flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#6A1ED8]" />
                      Postal Tag History ({postalHistory.length})
                    </h3>
                    <button
                      type="button"
                      onClick={onSavePostalHistory}
                      className="px-2.5 py-1 rounded-md bg-[#6A1ED8] text-white text-[11px] font-semibold hover:bg-[#5212B5] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Save Batch
                    </button>
                  </div>

                  {postalHistory.length === 0 ? (
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Every exported or printed Postal Tag batch is automatically saved here for quick reload.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                      {postalHistory.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 bg-white"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-[#270A54] truncate">
                                {entry.clientLabel}
                              </span>
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFF3EC] text-[#D94A00] shrink-0">
                                {entry.action}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                              {entry.recipientCount} {entry.recipientCount === 1 ? 'tag' : 'tags'} ·{' '}
                              {entry.recipientSummary} ·{' '}
                              {new Date(entry.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onRestorePostalHistory(entry)}
                              className="px-2 py-1 rounded border border-[#6A1ED8]/30 text-[10px] font-semibold text-[#6A1ED8] hover:bg-[#F4EEFD] cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePostalHistory(entry.id)}
                              aria-label={`Delete history ${entry.clientLabel}`}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                {/* Typography & Font Resize Controls */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5" />
                      Font &amp; Resize Options
                    </h3>
                    <button
                      type="button"
                      onClick={resetPostalTypography}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#6A1ED8] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Sizes
                    </button>
                  </div>

                  <FontControlPanel
                    label="Tag Font Family"
                    fontFamily={labelOptions.fontFamily ?? 'helvetica'}
                    customFontId={labelOptions.customFontId ?? null}
                    customFonts={customFonts}
                    onChangeFont={(family, fontId) =>
                      onChangeLabelOptions({
                        ...labelOptions,
                        fontFamily: family,
                        customFontId: fontId,
                      })
                    }
                    onUploadCustomFont={(file) => onUploadCustomFont(file, 'postal')}
                    onDeleteCustomFont={onDeleteCustomFont}
                  />

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Overall Tag Font Scale</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {Math.round((labelOptions.postalFontScale ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.5}
                      step={0.05}
                      value={labelOptions.postalFontScale ?? 1}
                      onChange={(e) =>
                        onChangeLabelOptions({
                          ...labelOptions,
                          postalFontScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#6A1ED8] cursor-pointer"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-1">
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">Name Size</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {labelOptions.postalNameSizePt ?? 20}pt
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={30}
                        step={0.5}
                        value={labelOptions.postalNameSizePt ?? 20}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalNameSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#270A54] cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">City Size</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {labelOptions.postalCitySizePt ?? 18}pt
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={28}
                        step={0.5}
                        value={labelOptions.postalCitySizePt ?? 18}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalCitySizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#CC1D24] cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">TO Address</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {labelOptions.postalAddressSizePt ?? 12}pt
                        </span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={20}
                        step={0.5}
                        value={labelOptions.postalAddressSizePt ?? 12}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalAddressSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#6A1ED8] cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">FROM Address</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {labelOptions.postalSenderSizePt ?? 10}pt
                        </span>
                      </div>
                      <input
                        type="range"
                        min={7}
                        max={16}
                        step={0.5}
                        value={labelOptions.postalSenderSizePt ?? 10}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalSenderSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#6A1ED8] cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5 col-span-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600">Phone Numbers</span>
                        <span className="font-mono text-slate-700 tabular-nums">
                          {labelOptions.postalPhoneSizePt ?? 14.5}pt
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={22}
                        step={0.5}
                        value={labelOptions.postalPhoneSizePt ?? 14.5}
                        onChange={(e) =>
                          onChangeLabelOptions({
                            ...labelOptions,
                            postalPhoneSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#6A1ED8] cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <hr className="border-slate-200" />

                {/* Recipient Source */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-500">
                      TO Recipients ({recipientSearch.trim()
                        ? `${filteredRecipients.length} of ${postalRecipients.length}`
                        : postalRecipients.length})
                    </h3>
                    <button
                      type="button"
                      onClick={addPostalRecipient}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#6A1ED8] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Tag
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={recipientSearch}
                      onChange={(e) => setRecipientSearch(e.target.value)}
                      placeholder="Filter by name, address, city, or phone..."
                      aria-label="Filter postal recipients"
                      className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#6A1ED8]"
                    />
                    {recipientSearch && (
                      <button
                        type="button"
                        onClick={() => setRecipientSearch('')}
                        aria-label="Clear recipient search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {filteredRecipients.length === 0 ? (
                    <div className="py-6 px-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-2">
                      <p className="text-xs text-slate-600">
                        No recipients match &ldquo;{recipientSearch.trim()}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() => setRecipientSearch('')}
                        className="text-xs font-medium text-[#6A1ED8] hover:underline cursor-pointer"
                      >
                        Clear search
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredRecipients.map(({ rec, index: idx }) => (
                        <div
                          key={rec.id}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rec.selected}
                                onChange={(e) =>
                                  updatePostalRecipient(rec.id, { selected: e.target.checked })
                                }
                                className="accent-[#6A1ED8]"
                              />
                              Tag #{idx + 1}
                            </label>
                            {postalRecipients.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePostalRecipient(rec.id)}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Remove postal tag"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={rec.name}
                            onChange={(e) => updatePostalRecipient(rec.id, { name: e.target.value })}
                            placeholder="Recipient Name (e.g. ATA UR REHMAN)"
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#6A1ED8]"
                          />
                          <textarea
                            rows={2}
                            value={rec.address}
                            onChange={(e) =>
                              updatePostalRecipient(rec.id, { address: e.target.value })
                            }
                            placeholder="Street / Office Address"
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#6A1ED8]"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={rec.city}
                              onChange={(e) =>
                                updatePostalRecipient(rec.id, { city: e.target.value })
                              }
                              placeholder="City (e.g. Gujranwala)"
                              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 focus:outline-none focus:border-[#6A1ED8]"
                            />
                            <input
                              type="text"
                              value={rec.phone}
                              onChange={(e) =>
                                updatePostalRecipient(rec.id, { phone: e.target.value })
                              }
                              placeholder="Phone (03xx-xxxxxxx)"
                              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-[#6A1ED8]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <hr className="border-slate-200" />

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-500">
                    FROM Sender Details (Permanent)
                  </h3>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Sender Address</span>
                    <textarea
                      rows={2}
                      value={defaults.senderAddress}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, senderAddress: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Sender Phone</span>
                    <input
                      type="text"
                      value={defaults.senderPhone}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, senderPhone: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                </div>
              </>
            ) : (
              <>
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
                </div>

                <hr className="border-slate-200" />

                <FontControlPanel
                  label="Slip Font Family"
                  fontFamily={labelOptions.fontFamily ?? 'helvetica'}
                  customFontId={labelOptions.customFontId ?? null}
                  customFonts={customFonts}
                  onChangeFont={(family, fontId) =>
                    onChangeLabelOptions({
                      ...labelOptions,
                      fontFamily: family,
                      customFontId: fontId,
                    })
                  }
                  onUploadCustomFont={(file) => onUploadCustomFont(file, 'postal')}
                  onDeleteCustomFont={onDeleteCustomFont}
                />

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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">
                      Sender Name / Office
                    </span>
                    <input
                      type="text"
                      value={defaults.senderOfficeName}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, senderOfficeName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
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
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:border-[#6A1ED8]"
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
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                      />
                    </label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Remarks / Note</span>
                    <input
                      type="text"
                      value={defaults.dispatchRemarks}
                      onChange={(e) =>
                        onChangeDefaults({ ...defaults, dispatchRemarks: e.target.value })
                      }
                      placeholder="Handle with care · Official Remittance Instruments Enclosed"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-700">Footer Note</span>
                    <input
                      type="text"
                      value={labelOptions.customFooterNote}
                      onChange={(e) =>
                        onChangeLabelOptions({ ...labelOptions, customFooterNote: e.target.value })
                      }
                      placeholder="Please verify enclosed cheque & serial reference upon receipt."
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:border-[#6A1ED8]"
                    />
                  </label>
                </div>
              </>
            )}

            <hr className="border-slate-200" />

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">Print Sheet Options</h3>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={labelOptions.showCutLine}
                  onChange={(e) =>
                    onChangeLabelOptions({ ...labelOptions, showCutLine: e.target.checked })
                  }
                  className="accent-[#6A1ED8]"
                />
                Show center cut line (for 2-up A4 sheets)
              </label>
              {mode === 'bank-slip' && (
                <>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={labelOptions.showAmountWords}
                      onChange={(e) =>
                        onChangeLabelOptions({ ...labelOptions, showAmountWords: e.target.checked })
                      }
                      className="accent-[#6A1ED8]"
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
                      className="accent-[#6A1ED8]"
                    />
                    Include Enclosures Checklist
                  </label>
                </>
              )}
            </div>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
            <div className="text-xs text-slate-600 flex items-center justify-between">
              <span>Output pages:</span>
              <span className="font-mono font-semibold text-slate-900">
                {pages.length}{' '}
                {effectiveOptions.layoutMode === 'two-up-a4' ? 'A4 sheets' : 'Half-A4 pages'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={labelItems.length === 0 || isExporting}
                onClick={onExportLabelsPdf}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isExporting ? (
                  <Download className="w-4 h-4 animate-bounce" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                {isExporting ? 'Generating...' : mode === 'postal' ? 'Export Tags PDF' : 'Export Slips PDF'}
              </button>
              <button
                type="button"
                disabled={labelItems.length === 0}
                onClick={onPrintLabels}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                {mode === 'postal' ? 'Print Tags' : 'Print Slips'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
