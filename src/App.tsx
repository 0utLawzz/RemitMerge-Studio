import { useEffect, useMemo, useState } from 'react';
import { Scissors } from 'lucide-react';
import { DataWorkspace } from './components/DataWorkspace';
import { DispatchLabelsWorkspace } from './components/DispatchLabelsWorkspace';
import { FormMergeWorkspace } from './components/FormMergeWorkspace';
import { HalfA4LabelCard } from './components/HalfA4LabelSheet';
import { MergedFormSheet } from './components/MergedFormSheet';
import { RecordsArchiveWorkspace } from './components/RecordsArchiveWorkspace';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  BRANDEX_LOGOS,
  BRANDEX_ORANGE_MARK,
  DEFAULT_BACK_IMAGE,
  DEFAULT_BATCH_DEFAULTS,
  DEFAULT_FIELD_PLACEMENTS,
  DEFAULT_FRONT_IMAGE,
  DEFAULT_LABEL_OPTIONS,
  DEFAULT_POSTAL_RECIPIENTS,
  DEFAULT_PRINT_OPTIONS,
  createInitialSampleRecords,
  parseNumericAmount,
} from './data/defaultData';
import {
  BatchDefaults,
  CustomBackgroundConfig,
  CustomFontAsset,
  FieldPlacement,
  LabelOptions,
  PostalRecipient,
  PostalTagHistoryEntry,
  PrintOptions,
  RemittanceRecord,
  SavedAccountTag,
  SavedArchiveBatch,
  WorkspaceTab,
} from './types';
import { fileToCustomFontAsset, registerBrowserFont } from './utils/fontManager';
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
  postalRecipients: 'remitmerge_postal_recipients_v1',
  postalHistory: 'remitmerge_postal_history_v1',
  savedAccounts: 'remitmerge_saved_accounts_v1',
  archives: 'remitmerge_archives_v1',
  customFonts: 'remitmerge_custom_fonts_v1',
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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('welcome');

  const [records, setRecords] = useState<RemittanceRecord[]>(() =>
    loadJson(STORAGE_KEYS.records, createInitialSampleRecords())
  );
  const [activeRecordId, setActiveRecordId] = useState<string>(() => records[0]?.id ?? '');
  const [defaults, setDefaults] = useState<BatchDefaults>(() => {
    const saved = loadJson<Partial<BatchDefaults>>(STORAGE_KEYS.defaults, {});
    const isOldSender = !saved.senderAddress || saved.senderAddress === 'Head Office Dispatch Desk';
    return {
      ...DEFAULT_BATCH_DEFAULTS,
      ...saved,
      authorizedPersonName: saved.authorizedPersonName ?? DEFAULT_BATCH_DEFAULTS.authorizedPersonName,
      authorizedPersonCnic: saved.authorizedPersonCnic ?? DEFAULT_BATCH_DEFAULTS.authorizedPersonCnic,
      senderOfficeName:
        !saved.senderOfficeName || saved.senderOfficeName === 'Remittance & Dispatch Section'
          ? DEFAULT_BATCH_DEFAULTS.senderOfficeName
          : saved.senderOfficeName,
      senderAddress: isOldSender ? DEFAULT_BATCH_DEFAULTS.senderAddress : saved.senderAddress!,
      senderPhone: !saved.senderPhone ? DEFAULT_BATCH_DEFAULTS.senderPhone : saved.senderPhone,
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
      fontFamily: saved.fontFamily ?? 'helvetica',
      fontScale: saved.fontScale ?? 1,
      customFontId: saved.customFontId ?? null,
    };
  });
  const [labelOptions, setLabelOptions] = useState<LabelOptions>(() => {
    const saved = loadJson<Partial<LabelOptions>>(STORAGE_KEYS.labelOptions, {});
    return {
      ...DEFAULT_LABEL_OPTIONS,
      ...saved,
      customLogoDataUrl: saved.customLogoDataUrl ?? null,
      customLogoName: saved.customLogoName ?? null,
      fontFamily: saved.fontFamily ?? 'helvetica',
      customFontId: saved.customFontId ?? null,
      postalFontScale: saved.postalFontScale ?? 1,
      postalNameSizePt: saved.postalNameSizePt ?? DEFAULT_LABEL_OPTIONS.postalNameSizePt,
      postalAddressSizePt: saved.postalAddressSizePt ?? DEFAULT_LABEL_OPTIONS.postalAddressSizePt,
      postalCitySizePt: saved.postalCitySizePt ?? DEFAULT_LABEL_OPTIONS.postalCitySizePt,
      postalSenderSizePt: saved.postalSenderSizePt ?? DEFAULT_LABEL_OPTIONS.postalSenderSizePt,
      postalPhoneSizePt: saved.postalPhoneSizePt ?? DEFAULT_LABEL_OPTIONS.postalPhoneSizePt,
      showPostalBottomStrip: saved.showPostalBottomStrip ?? false,
      postalBottomMode: saved.postalBottomMode ?? 'both',
      postalBottomText: saved.postalBottomText ?? '',
      postalBottomImages: Array.isArray(saved.postalBottomImages) ? saved.postalBottomImages : [],
      showLogoInFromField: saved.showLogoInFromField ?? true,
      brandexLogo: saved.brandexLogo ?? 'brandex-purple-orange',
      showAccountTag: saved.showAccountTag ?? false,
      accountTagStyle: saved.accountTagStyle ?? 'ribbon',
      accountTagLabel: saved.accountTagLabel ?? 'A/C NO.',
      accountTagNumber: saved.accountTagNumber ?? '',
      accountTagTitle: saved.accountTagTitle ?? '',
      showClientRibbon: saved.showClientRibbon ?? false,
      clientRibbonText: saved.clientRibbonText ?? '',
      clientRibbonColor: saved.clientRibbonColor ?? 'orange',
    };
  });
  const [postalRecipients, setPostalRecipients] = useState<PostalRecipient[]>(() =>
    loadJson(STORAGE_KEYS.postalRecipients, DEFAULT_POSTAL_RECIPIENTS)
  );
  const [postalHistory, setPostalHistory] = useState<PostalTagHistoryEntry[]>(() =>
    loadJson(STORAGE_KEYS.postalHistory, [])
  );
  const [savedAccountTags, setSavedAccountTags] = useState<SavedAccountTag[]>(() =>
    loadJson(STORAGE_KEYS.savedAccounts, [])
  );
  const [customFonts, setCustomFonts] = useState<CustomFontAsset[]>(() =>
    loadJson(STORAGE_KEYS.customFonts, [])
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

  // Re-register any persisted custom fonts in browser FontFace registry
  useEffect(() => {
    customFonts.forEach((font) => {
      void registerBrowserFont(font);
    });
  }, [customFonts]);

  // Persist workspace state privately in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
    } catch {
      /* ignore quota errors */
    }
  }, [records]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.defaults, JSON.stringify(defaults));
    } catch {
      /* ignore quota errors */
    }
  }, [defaults]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.placements, JSON.stringify(placements));
    } catch {
      /* ignore quota errors */
    }
  }, [placements]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.printOptions, JSON.stringify(printOptions));
    } catch {
      /* ignore quota errors */
    }
  }, [printOptions]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.labelOptions, JSON.stringify(labelOptions));
    } catch {
      /* ignore quota errors */
    }
  }, [labelOptions]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.postalRecipients, JSON.stringify(postalRecipients));
    } catch {
      /* ignore quota errors */
    }
  }, [postalRecipients]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.postalHistory, JSON.stringify(postalHistory));
    } catch {
      /* ignore quota errors */
    }
  }, [postalHistory]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedAccounts, JSON.stringify(savedAccountTags));
    } catch {
      /* ignore quota errors */
    }
  }, [savedAccountTags]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.archives, JSON.stringify(archives));
    } catch {
      /* ignore quota errors */
    }
  }, [archives]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customFonts, JSON.stringify(customFonts));
    } catch {
      showToast('Custom font is active for this session (too large to save permanently).');
    }
  }, [customFonts]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3600);
  };

  const selectedRecords = useMemo(() => records.filter((r) => r.selected), [records]);
  const activePostalCount = useMemo(
    () => postalRecipients.filter((r) => r.selected).length,
    [postalRecipients]
  );

  const activeFormCustomFont = useMemo(
    () =>
      printOptions.fontFamily === 'custom'
        ? customFonts.find((f) => f.id === printOptions.customFontId) ?? customFonts[0] ?? null
        : null,
    [printOptions.fontFamily, printOptions.customFontId, customFonts]
  );

  const activeLabelCustomFont = useMemo(
    () =>
      labelOptions.fontFamily === 'custom'
        ? customFonts.find((f) => f.id === labelOptions.customFontId) ?? customFonts[0] ?? null
        : null,
    [labelOptions.fontFamily, labelOptions.customFontId, customFonts]
  );

  const handleUploadCustomFont = async (file?: File, target?: 'form' | 'postal') => {
    if (!file) return;
    try {
      const asset = await fileToCustomFontAsset(file);
      setCustomFonts((prev) => [...prev, asset]);
      if (target === 'form') {
        setPrintOptions((prev) => ({ ...prev, fontFamily: 'custom', customFontId: asset.id }));
      } else if (target === 'postal') {
        setLabelOptions((prev) => ({ ...prev, fontFamily: 'custom', customFontId: asset.id }));
      }
      const note =
        asset.format === 'woff' || asset.format === 'woff2'
          ? ' (preview/print ready; use .ttf/.otf for PDF embedding)'
          : '';
      showToast(`Uploaded font "${asset.name}"${note}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Font upload failed');
    }
  };

  const handleDeleteCustomFont = (fontId: string) => {
    setCustomFonts((prev) => prev.filter((f) => f.id !== fontId));
    setPrintOptions((prev) =>
      prev.customFontId === fontId ? { ...prev, fontFamily: 'helvetica', customFontId: null } : prev
    );
    setLabelOptions((prev) =>
      prev.customFontId === fontId ? { ...prev, fontFamily: 'helvetica', customFontId: null } : prev
    );
    showToast('Removed custom font from library');
  };

  const effectiveLabelOptions: LabelOptions = useMemo(
    () => ({
      ...labelOptions,
      labelStyle: activeTab === 'slips' ? 'bank-slip' : 'postal-tag',
      postalSource: activeTab === 'slips' ? 'records' : 'custom',
    }),
    [labelOptions, activeTab]
  );

  const labelItems = useMemo(
    () => buildDispatchLabels(records, defaults, effectiveLabelOptions, postalRecipients),
    [records, defaults, effectiveLabelOptions, postalRecipients]
  );

  const labelPages = useMemo(() => {
    if (effectiveLabelOptions.layoutMode === 'single-half-a4') {
      return labelItems.map((i) => [i]);
    }
    const pairs = [];
    for (let i = 0; i < labelItems.length; i += 2) {
      pairs.push(labelItems.slice(i, i + 2));
    }
    return pairs;
  }, [labelItems, effectiveLabelOptions.layoutMode]);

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
        customFont: activeFormCustomFont,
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

  const savePostalTagsToHistory = (action: PostalTagHistoryEntry['action']) => {
    const active = postalRecipients.filter((r) => r.selected);
    const list = active.length > 0 ? active : postalRecipients;
    if (list.length === 0) return;

    const entry: PostalTagHistoryEntry = {
      id: `phist-${Date.now()}`,
      createdAt: new Date().toISOString(),
      action,
      clientLabel: (labelOptions.clientRibbonText ?? '').trim() || list[0]?.name || 'Postal Batch',
      recipientCount: list.length,
      recipientSummary: list
        .map((r) => r.name || r.city || 'Recipient')
        .filter(Boolean)
        .slice(0, 3)
        .join(', '),
      recipients: list.map((r) => ({ ...r })),
      labelOptionsSnapshot: {
        brandexLogo: labelOptions.brandexLogo,
        customLogoDataUrl: labelOptions.customLogoDataUrl,
        customLogoName: labelOptions.customLogoName,
        showClientRibbon: Boolean(labelOptions.showClientRibbon),
        clientRibbonText: labelOptions.clientRibbonText ?? '',
        clientRibbonColor: labelOptions.clientRibbonColor ?? 'orange',
        showLogoInFromField: labelOptions.showLogoInFromField ?? true,
        showAccountTag: Boolean(labelOptions.showAccountTag),
        accountTagStyle: labelOptions.accountTagStyle ?? 'ribbon',
        accountTagLabel: labelOptions.accountTagLabel ?? 'A/C NO.',
        accountTagNumber: labelOptions.accountTagNumber ?? '',
        accountTagTitle: labelOptions.accountTagTitle ?? '',
        showPostalBottomStrip: Boolean(labelOptions.showPostalBottomStrip),
        postalBottomMode: labelOptions.postalBottomMode ?? 'both',
        postalBottomText: labelOptions.postalBottomText ?? '',
        postalBottomImages: [...(labelOptions.postalBottomImages ?? [])],
      },
    };
    setPostalHistory((prev) => [entry, ...prev].slice(0, 40));
    if (action === 'Saved') {
      showToast(`Saved "${entry.clientLabel}" to Postal Tag History`);
    }
  };

  const restorePostalHistoryEntry = (entry: PostalTagHistoryEntry) => {
    setPostalRecipients(entry.recipients.map((r) => ({ ...r })));
    setLabelOptions((prev) => ({
      ...prev,
      ...entry.labelOptionsSnapshot,
    }));
    showToast(`Restored "${entry.clientLabel}" from history`);
  };

  const deletePostalHistoryEntry = (id: string) => {
    setPostalHistory((prev) => prev.filter((item) => item.id !== id));
    showToast('Removed entry from Postal Tag History');
  };

  const handleExportLabelsPdf = async (modeOverride?: 'postal' | 'bank-slip') => {
    try {
      setIsExporting(true);
      const targetMode = modeOverride ?? (activeTab === 'slips' ? 'bank-slip' : 'postal');
      const opts: LabelOptions = {
        ...labelOptions,
        labelStyle: targetMode === 'bank-slip' ? 'bank-slip' : 'postal-tag',
        postalSource: targetMode === 'bank-slip' ? 'records' : 'custom',
      };
      const items = buildDispatchLabels(records, defaults, opts, postalRecipients);
      const pdfBytes = await exportDispatchLabelsPdf({
        items,
        options: opts,
        customFont: activeLabelCustomFont,
      });
      const filename =
        targetMode === 'postal'
          ? `Brandex_Postal_Tags_HalfA4_${new Date().toISOString().slice(0, 10)}.pdf`
          : `Bank_Dispatch_Slips_HalfA4_${new Date().toISOString().slice(0, 10)}.pdf`;
      downloadBytesAsFile(pdfBytes, filename);
      if (targetMode === 'bank-slip') {
        saveBatchToArchive('Dispatched');
      } else {
        savePostalTagsToHistory('Exported');
      }
      showToast(`Exported ${items.length} Half-A4 tags to ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintForms = () => {
    setPrintTarget('forms');
    saveBatchToArchive('Printed');
    setTimeout(() => window.print(), 80);
  };

  const handlePrintLabels = (modeOverride?: 'postal' | 'bank-slip') => {
    const targetMode = modeOverride ?? (activeTab === 'slips' ? 'bank-slip' : 'postal');
    setPrintTarget('labels');
    if (targetMode === 'bank-slip') {
      saveBatchToArchive('Dispatched');
    } else {
      savePostalTagsToHistory('Printed');
    }
    setTimeout(() => window.print(), 80);
  };

  const primaryCta = () => {
    if (activeTab === 'welcome') {
      return (
        <button
          type="button"
          onClick={() => setActiveTab('merge')}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Form Merge
        </button>
      );
    }
    if (activeTab === 'postal') {
      return (
        <button
          type="button"
          disabled={labelItems.length === 0 || isExporting}
          onClick={() => handleExportLabelsPdf('postal')}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#270A54] text-white hover:bg-[#5212B5] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export Tags PDF
        </button>
      );
    }
    if (activeTab === 'slips') {
      return (
        <button
          type="button"
          disabled={labelItems.length === 0 || isExporting}
          onClick={() => handleExportLabelsPdf('bank-slip')}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export Slips PDF
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={selectedRecords.length === 0 || isExporting}
        onClick={handleExportFormsPdf}
        className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#6A1ED8] text-white hover:bg-[#5212B5] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Export Archive PDF
      </button>
    );
  };

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#F7F5FB] text-slate-900">
        {/* Top Bar Contract: Brand wordmark — single-line nav links (Postal Tags separated) — 1 primary CTA */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#FB5902]/35 px-6 py-3">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
            <a
              href="#welcome"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('welcome');
              }}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <img
                src={BRANDEX_ORANGE_MARK}
                alt="Brandex"
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain shrink-0"
              />
              <img
                src={BRANDEX_LOGOS['brandex-purple-orange'].src}
                alt="Brandex Studio"
                referrerPolicy="no-referrer"
                className="h-6 object-contain hidden sm:block shrink-0"
              />
            </a>

            <nav className="flex items-center gap-5 overflow-x-auto text-sm font-medium">
              {(
                [
                  { id: 'welcome', label: 'Home' },
                  { id: 'data', label: 'Data & Import' },
                  { id: 'merge', label: 'Form Merge' },
                  { id: 'records', label: 'Records & Library' },
                ] as { id: WorkspaceTab; label: string }[]
              ).map((tab) => {
                const isActive =
                  activeTab === tab.id || (tab.id === 'merge' && activeTab === 'slips');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[#6A1ED8] text-[#6A1ED8] font-semibold'
                        : 'border-transparent text-slate-600 hover:text-[#270A54] hover:border-[#FB5902]/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <span className="h-4 w-px bg-[#6A1ED8]/25 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setActiveTab('postal')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'postal'
                    ? 'border-[#FB5902] text-[#FB5902] font-semibold'
                    : 'border-transparent text-slate-600 hover:text-[#FB5902] hover:border-[#FB5902]/40'
                }`}
              >
                Postal Tags
              </button>
            </nav>

            <div className="shrink-0">{primaryCta()}</div>
          </div>
        </header>

        {/* Active Workspace */}
        <main className="flex-1">
          {activeTab === 'welcome' && (
            <WelcomeScreen
              recordCount={records.length}
              selectedRecordCount={selectedRecords.length}
              archiveCount={archives.length}
              postalCount={postalRecipients.length}
              activePostalCount={activePostalCount}
              postalHistoryCount={postalHistory.length}
              customFonts={customFonts}
              onNavigate={setActiveTab}
              onUploadCustomFont={(file) => handleUploadCustomFont(file)}
            />
          )}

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
              customFonts={customFonts}
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
              onOpenBankSlips={() => setActiveTab('slips')}
              onExportPdf={handleExportFormsPdf}
              onPrintForms={handlePrintForms}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'slips' && (
            <DispatchLabelsWorkspace
              mode="bank-slip"
              records={records}
              defaults={defaults}
              onChangeDefaults={setDefaults}
              labelOptions={labelOptions}
              onChangeLabelOptions={setLabelOptions}
              postalRecipients={postalRecipients}
              onChangePostalRecipients={setPostalRecipients}
              postalHistory={postalHistory}
              onSavePostalHistory={() => savePostalTagsToHistory('Saved')}
              onRestorePostalHistory={restorePostalHistoryEntry}
              onDeletePostalHistory={deletePostalHistoryEntry}
              savedAccountTags={savedAccountTags}
              onChangeSavedAccountTags={setSavedAccountTags}
              customFonts={customFonts}
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
              onExportLabelsPdf={() => handleExportLabelsPdf('bank-slip')}
              onPrintLabels={() => handlePrintLabels('bank-slip')}
              onBack={() => setActiveTab('merge')}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'postal' && (
            <DispatchLabelsWorkspace
              mode="postal"
              records={records}
              defaults={defaults}
              onChangeDefaults={setDefaults}
              labelOptions={labelOptions}
              onChangeLabelOptions={setLabelOptions}
              postalRecipients={postalRecipients}
              onChangePostalRecipients={setPostalRecipients}
              postalHistory={postalHistory}
              onSavePostalHistory={() => savePostalTagsToHistory('Saved')}
              onRestorePostalHistory={restorePostalHistoryEntry}
              onDeletePostalHistory={deletePostalHistoryEntry}
              savedAccountTags={savedAccountTags}
              onChangeSavedAccountTags={setSavedAccountTags}
              customFonts={customFonts}
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
              onExportLabelsPdf={() => handleExportLabelsPdf('postal')}
              onPrintLabels={() => handlePrintLabels('postal')}
              onBack={() => setActiveTab('welcome')}
              isExporting={isExporting}
            />
          )}

          {activeTab === 'records' && (
            <RecordsArchiveWorkspace
              batches={archives}
              customFonts={customFonts}
              customBg={customBg}
              labelOptions={labelOptions}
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
                    customFont: activeFormCustomFont,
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
              onUploadCustomFont={handleUploadCustomFont}
              onDeleteCustomFont={handleDeleteCustomFont}
              onApplyFontToForms={(fontId) => {
                setPrintOptions((prev) => ({
                  ...prev,
                  fontFamily: 'custom',
                  customFontId: fontId,
                }));
                setActiveTab('merge');
                showToast('Applied custom font to Form Merge');
              }}
              onApplyFontToPostal={(fontId) => {
                setLabelOptions((prev) => ({
                  ...prev,
                  fontFamily: 'custom',
                  customFontId: fontId,
                }));
                setActiveTab('postal');
                showToast('Applied custom font to Postal Mail Tags');
              }}
              onOpenBankSlips={() => setActiveTab('slips')}
              onOpenFormMerge={() => setActiveTab('merge')}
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
                  customFont={activeFormCustomFont}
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
                effectiveLabelOptions.layoutMode === 'two-up-a4'
                  ? 'print-page-a4'
                  : 'print-page-half-a4'
              }
            >
              {pair[0] && (
                <HalfA4LabelCard
                  item={pair[0]}
                  options={effectiveLabelOptions}
                  customFont={activeLabelCustomFont}
                />
              )}
              {effectiveLabelOptions.layoutMode === 'two-up-a4' &&
                effectiveLabelOptions.showCutLine && (
                  <div
                    className="absolute left-0 right-0 flex items-center px-3"
                    style={{ top: '148.5mm', transform: 'translateY(-50%)' }}
                  >
                    <Scissors className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                  </div>
                )}
              {effectiveLabelOptions.layoutMode === 'two-up-a4' && pair[1] && (
                <HalfA4LabelCard
                  item={pair[1]}
                  options={effectiveLabelOptions}
                  customFont={activeLabelCustomFont}
                />
              )}
            </div>
          ))}
      </div>
    </>
  );
}
