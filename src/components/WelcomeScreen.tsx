import React, { useRef } from 'react';
import {
  Archive,
  ArrowRight,
  FileSpreadsheet,
  FileText,
  Mail,
  ReceiptText,
  Type,
  Upload,
} from 'lucide-react';
import { BRANDEX_LOGOS } from '../data/defaultData';
import { CustomFontAsset, WorkspaceTab } from '../types';

interface WelcomeScreenProps {
  recordCount: number;
  selectedRecordCount: number;
  archiveCount: number;
  postalCount: number;
  activePostalCount: number;
  customFonts: CustomFontAsset[];
  onNavigate: (tab: WorkspaceTab) => void;
  onUploadCustomFont: (file?: File) => Promise<void>;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  recordCount,
  selectedRecordCount,
  archiveCount,
  postalCount,
  activePostalCount,
  customFonts,
  onNavigate,
  onUploadCustomFont,
}) => {
  const fontInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#FAF8F7] flex flex-col justify-between">
      {/* Subtle ornamental top rule */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#5B1020] via-[#C59B38] to-[#5B1020]" />

      <div className="max-w-[1200px] w-full mx-auto px-6 py-12 md:py-16 space-y-12 flex-1 flex flex-col justify-center">
        {/* Authoritative Brand Hero */}
        <div className="text-center max-w-2xl mx-auto space-y-5">
          <div className="inline-flex items-center justify-center">
            <div className="w-24 h-24 md:w-28 md:h-28 rounded-full p-1 bg-white border border-[#C59B38]/60 shadow-sm">
              <img
                src={BRANDEX_LOGOS['ornate-seal'].src}
                alt="Brandex Law Associates Seal"
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#7A1424]">
              Brandex Law Associates
            </p>
            <h1 className="font-serif-brand text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight text-[#2B0A12] leading-[1.15] text-balance">
              Document &amp; Dispatch Workspace
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
              Choose your workspace below. Prepare batch remittance forms and maintain your archive library, or open the standalone Postal Mail Tags printer.
            </p>
          </div>
        </div>

        {/* Section 1: Document Generation & Library vs Standalone Postal Utility */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Document Generation Group (8 columns) */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wide uppercase text-slate-500">
                Document Generation Suite
              </span>
              <span className="text-xs text-slate-400">CSV · A4 Forms · Archive</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1 items-stretch">
              {/* Card 1: Mail Merge & Forms */}
              <div className="group bg-white border border-slate-200 hover:border-[#7A1424]/50 rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#7A1424] text-white flex items-center justify-center shadow-xs">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-serif-brand text-xl font-bold text-[#2B0A12]">
                      Mail Merge &amp; Forms
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Import CSV rows, align Meezan Bank remittance fields on A4, customize fonts, and export archive-ready PDFs.
                    </p>
                  </div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums pt-1">
                    {recordCount} records
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    {selectedRecordCount} selected
                  </div>
                </div>

                <div className="pt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('merge')}
                    className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#7A1424] text-white text-sm font-semibold hover:bg-[#5E0F1B] transition-colors cursor-pointer"
                  >
                    <span>Open Form Merge</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('data')}
                      className="inline-flex items-center gap-1.5 font-medium text-[#5B1020] hover:underline cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Data &amp; CSV Import
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('slips')}
                      className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#5B1020] hover:underline cursor-pointer"
                    >
                      <ReceiptText className="w-3.5 h-3.5" />
                      Bank Slips
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: Records & Library */}
              <div className="group bg-white border border-slate-200 hover:border-[#C59B38] rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#C59B38] text-[#2B0A12] flex items-center justify-center shadow-xs">
                    <Archive className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-serif-brand text-xl font-bold text-[#2B0A12]">
                      Records &amp; Library
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Review saved batch logs, explore branch remittance charts, and manage form templates, seals, and custom fonts.
                    </p>
                  </div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums pt-1">
                    {archiveCount} saved {archiveCount === 1 ? 'batch' : 'batches'}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    {customFonts.length} custom {customFonts.length === 1 ? 'font' : 'fonts'}
                  </div>
                </div>

                <div className="pt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('records')}
                    className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#2B0A12] text-white text-sm font-semibold hover:bg-[#4A1220] transition-colors cursor-pointer"
                  >
                    <span>Open Records &amp; Library</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                    <span className="text-slate-500">Branch analytics &amp; reprints</span>
                    <button
                      type="button"
                      onClick={() => fontInputRef.current?.click()}
                      className="inline-flex items-center gap-1 font-medium text-[#7A1424] hover:underline cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Add Font
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Separate Standalone Utility (4 columns) */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wide uppercase text-[#141B4D]">
                Standalone Utility
              </span>
              <span className="text-xs text-slate-400">Separate Tool</span>
            </div>

            <div className="group bg-[#FDF8F6] border border-[#141B4D]/25 hover:border-[#141B4D]/60 rounded-2xl p-6 flex-1 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#141B4D] text-white flex items-center justify-center shadow-xs">
                  <Mail className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif-brand text-xl font-bold text-[#141B4D]">
                    Postal Mail Tags
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Independent Half-A4 courier address tags (<span className="font-semibold text-slate-800">TO | FROM</span>). Not tied to remittance doc generation—manage custom recipients, logos, and font sizes freely.
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums pt-1">
                  {postalCount} {postalCount === 1 ? 'address' : 'addresses'}
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  {activePostalCount} active
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  210 × 148.5 mm
                </div>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('postal')}
                  className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#141B4D] text-white text-sm font-semibold hover:bg-[#1E2A6E] transition-colors cursor-pointer"
                >
                  <span>Open Postal Mail Tags</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <div className="text-xs text-slate-500 pt-0.5">
                  Includes live address search, custom logos &amp; PDF export
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Custom Assets Strip */}
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <Type className="w-4 h-4 text-[#7A1424] shrink-0" />
            <span>
              All records, custom backgrounds, logos, and uploaded fonts stay privately in your browser. Supports{' '}
              <span className="font-mono font-medium text-slate-800">.ttf</span> /{' '}
              <span className="font-mono font-medium text-slate-800">.otf</span> for direct PDF embedding.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <input
              ref={fontInputRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              className="hidden"
              onChange={(e) => {
                onUploadCustomFont(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fontInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Custom Font
            </button>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-200/80 py-4 px-6 text-center text-xs text-slate-500">
        Brandex Law Associates · Private Local Browser Workspace
      </footer>
    </div>
  );
};
