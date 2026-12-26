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
  postalHistoryCount: number;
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
  postalHistoryCount,
  customFonts,
  onNavigate,
  onUploadCustomFont,
}) => {
  const fontInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F7F5FB] flex flex-col justify-between">
      {/* Brandex Purple & Orange top accent bar */}
      <div className="h-[4px] w-full bg-gradient-to-r from-[#6A1ED8] via-[#FB5902] to-[#6A1ED8]" />

      <div className="max-w-[1200px] w-full mx-auto px-6 py-12 md:py-14 space-y-11 flex-1 flex flex-col justify-center">
        {/* Authoritative Brandex Purple & Orange Hero */}
        <div className="text-center max-w-2xl mx-auto space-y-5">
          <div className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-white border border-[#6A1ED8]/20 shadow-sm">
            <img
              src={BRANDEX_LOGOS['brandex-purple-orange'].src}
              alt="Brandex"
              referrerPolicy="no-referrer"
              className="h-12 sm:h-14 md:h-16 object-contain"
            />
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#FB5902]">
              Get Legal · Studio Workspace
            </p>
            <h1 className="font-serif-brand text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight text-[#270A54] leading-[1.15] text-balance">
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
              <span className="text-xs font-semibold tracking-wide uppercase text-[#6A1ED8]">
                Document Generation Suite
              </span>
              <span className="text-xs text-slate-500">CSV · A4 Forms · Archive</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1 items-stretch">
              {/* Card 1: Mail Merge & Forms */}
              <div className="group bg-white border border-[#6A1ED8]/15 hover:border-[#6A1ED8]/60 rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#6A1ED8] text-white flex items-center justify-center shadow-xs">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-serif-brand text-xl font-bold text-[#270A54]">
                      Mail Merge &amp; Forms
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Import CSV rows, search by CNIC or branch code, align Meezan Bank remittance fields on A4, and export archive-ready PDFs.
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
                    className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#6A1ED8] text-white text-sm font-semibold hover:bg-[#5212B5] transition-colors cursor-pointer"
                  >
                    <span>Open Form Merge</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('data')}
                      className="inline-flex items-center gap-1.5 font-medium text-[#6A1ED8] hover:underline cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Data &amp; CSV Import
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('slips')}
                      className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#6A1ED8] hover:underline cursor-pointer"
                    >
                      <ReceiptText className="w-3.5 h-3.5" />
                      Bank Slips
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: Records & Library */}
              <div className="group bg-white border border-[#6A1ED8]/15 hover:border-[#FB5902]/60 rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#270A54] text-white flex items-center justify-center shadow-xs">
                    <Archive className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-serif-brand text-xl font-bold text-[#270A54]">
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
                    className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#270A54] text-white text-sm font-semibold hover:bg-[#3A1178] transition-colors cursor-pointer"
                  >
                    <span>Open Records &amp; Library</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                    <span className="text-slate-500">Branch analytics &amp; reprints</span>
                    <button
                      type="button"
                      onClick={() => fontInputRef.current?.click()}
                      className="inline-flex items-center gap-1 font-medium text-[#FB5902] hover:underline cursor-pointer"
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
              <span className="text-xs font-semibold tracking-wide uppercase text-[#FB5902]">
                Standalone Utility
              </span>
              <span className="text-xs text-slate-500">Separate Tool</span>
            </div>

            <div className="group bg-[#FFF8F4] border border-[#FB5902]/30 hover:border-[#FB5902] rounded-2xl p-6 flex-1 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#FB5902] text-white flex items-center justify-center shadow-xs">
                  <Mail className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif-brand text-xl font-bold text-[#270A54]">
                    Postal Mail Tags
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Independent Half-A4 courier address tags (<span className="font-semibold text-[#6A1ED8]">TO | FROM</span>). Includes client ribbons, account badges, enclosed items footer, and tag history.
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums pt-1">
                  {postalCount} {postalCount === 1 ? 'address' : 'addresses'}
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  {activePostalCount} active
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  {postalHistoryCount} saved
                </div>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('postal')}
                  className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#FB5902] text-white text-sm font-semibold hover:bg-[#D94A00] transition-colors cursor-pointer"
                >
                  <span>Open Postal Mail Tags</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <div className="text-xs text-slate-500 pt-0.5">
                  Client ribbon, FROM logo, enclosed items &amp; history
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Custom Assets Strip */}
        <div className="bg-white border border-[#6A1ED8]/15 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <Type className="w-4 h-4 text-[#6A1ED8] shrink-0" />
            <span>
              All records, custom backgrounds, logos, and uploaded fonts stay privately in your browser. Includes square &amp; legal display fonts plus{' '}
              <span className="font-mono font-medium text-slate-800">.ttf</span> /{' '}
              <span className="font-mono font-medium text-slate-800">.otf</span> embedding.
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#6A1ED8]/30 bg-white text-[#6A1ED8] hover:bg-[#F4EEFD] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Custom Font
            </button>
          </div>
        </div>
      </div>

      <footer className="border-t border-[#6A1ED8]/15 py-4 px-6 text-center text-xs text-slate-500">
        Brandex · Get Legal · Private Local Browser Workspace
      </footer>
    </div>
  );
};
