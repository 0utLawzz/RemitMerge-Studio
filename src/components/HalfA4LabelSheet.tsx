import React from 'react';
import { Phone } from 'lucide-react';
import { BRANDEX_LOGOS } from '../data/defaultData';
import { CustomFontAsset, LabelOptions } from '../types';
import { getCssFontFamily } from '../utils/fontManager';
import { DispatchLabelItem } from '../utils/labelGrouping';

interface HalfA4LabelCardProps {
  item: DispatchLabelItem;
  options: LabelOptions;
  customFont?: CustomFontAsset | null;
}

const RIBBON_PALETTES = {
  purple: { fill: '#6A1ED8', dark: '#4A0EA3', fold: '#340875', text: '#FFFFFF' },
  orange: { fill: '#FB5902', dark: '#C94400', fold: '#8F2F00', text: '#FFFFFF' },
  red: { fill: '#E31E24', dark: '#A80D12', fold: '#75070B', text: '#FFFFFF' },
  gold: { fill: '#E6B74E', dark: '#B88422', fold: '#855D12', text: '#270A54' },
} as const;

export const HalfA4LabelCard: React.FC<HalfA4LabelCardProps> = ({
  item,
  options,
  customFont = null,
}) => {
  const cssFontFamily = getCssFontFamily(options.fontFamily ?? 'helvetica', customFont);
  const scale = options.postalFontScale ?? 1;

  if (options.labelStyle === 'postal-tag') {
    const logoSrc =
      options.customLogoDataUrl ||
      BRANDEX_LOGOS[options.brandexLogo]?.src ||
      BRANDEX_LOGOS['brandex-purple-orange'].src;
    const showLogoInFrom = options.showLogoInFromField ?? true;
    const isLongName = (item.recipientName || '').length > 22;
    const baseNamePt = options.postalNameSizePt ?? 20;
    const namePt = Number(((isLongName ? baseNamePt * 0.78 : baseNamePt) * scale).toFixed(1));
    const addressPt = Number(((options.postalAddressSizePt ?? 12) * scale).toFixed(1));
    const cityPt = Number(((options.postalCitySizePt ?? 18) * scale).toFixed(1));
    const senderPt = Number(((options.postalSenderSizePt ?? 10) * scale).toFixed(1));
    const phonePt = Number(((options.postalPhoneSizePt ?? 14.5) * scale).toFixed(1));
    const senderPhonePt = Number((Math.max(8.5, (options.postalPhoneSizePt ?? 14.5) - 1) * scale).toFixed(1));

    const showBottom = Boolean(options.showPostalBottomStrip);
    const bottomMode = options.postalBottomMode ?? 'both';
    const bottomImages = options.postalBottomImages ?? [];
    const bottomText = (options.postalBottomText ?? '').trim();
    const showImages = showBottom && (bottomMode === 'images' || bottomMode === 'both') && bottomImages.length > 0;
    const showText = showBottom && (bottomMode === 'text' || bottomMode === 'both') && Boolean(bottomText);
    const hasBottomPlaceholder = showBottom && !showImages && !showText;

    const accountLabel = (options.accountTagLabel ?? 'A/C NO.').trim() || 'A/C NO.';
    const accountNumber = (options.accountTagNumber ?? '').trim();
    const accountTitle = (options.accountTagTitle ?? '').trim();
    const accountStyle = options.accountTagStyle ?? 'ribbon';
    const hasAccount = Boolean(options.showAccountTag) && Boolean(accountNumber);
    const showAccountLabel = hasAccount && accountStyle === 'label';
    const showAccountRibbon = hasAccount && accountStyle === 'ribbon';

    const clientRibbonText = (options.clientRibbonText ?? '').trim();
    const showClientRibbon = Boolean(options.showClientRibbon) && Boolean(clientRibbonText);
    const ribbonColors = RIBBON_PALETTES[options.clientRibbonColor ?? 'orange'];

    return (
      <div
        className="bg-white relative box-border flex flex-col justify-between"
        style={{
          width: '210mm',
          height: '148.5mm',
          padding: '10mm 12mm',
        }}
      >
        {/* Optional Folded Pointed Bookmark Ribbon for Client Name / Code */}
        {showClientRibbon && (
          <div
            className="absolute z-20 flex items-center pointer-events-none"
            style={{
              left: '8.5mm',
              top: '6mm',
              height: '9mm',
            }}
          >
            {/* Folded wrap shadow behind frame edge */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: '0.8mm',
                width: '3.5mm',
                height: '8.6mm',
                backgroundColor: ribbonColors.fold,
                borderRadius: '1.8mm 0 0 1.8mm',
              }}
            />
            <div
              className="relative flex items-center pl-4 pr-6 h-full shadow-sm"
              style={{
                background: `linear-gradient(90deg, ${ribbonColors.fill} 0%, ${ribbonColors.dark} 100%)`,
                clipPath: 'polygon(0 0, calc(100% - 4.5mm) 0, 100% 50%, calc(100% - 4.5mm) 100%, 0 100%)',
                minWidth: '42mm',
                maxWidth: '96mm',
                borderRadius: '1mm 0 0 1mm',
              }}
            >
              <span
                style={{ fontFamily: cssFontFamily, color: ribbonColors.text }}
                className="text-[8.5pt] font-extrabold uppercase tracking-wider truncate"
              >
                {clientRibbonText}
              </span>
            </div>
          </div>
        )}

        <div className="w-full h-full border-[2.4pt] border-[#6A1ED8] flex flex-col overflow-hidden bg-white">
          {/* Row 1: TO | FROM */}
          <div
            className="grid grid-cols-12 border-b-[2pt] border-[#6A1ED8] shrink-0 bg-[#F4EEFD]"
            style={{ height: '10.5mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#6A1ED8] flex items-center justify-center">
              <span className="font-display font-extrabold text-[12pt] tracking-widest text-[#6A1ED8]">
                TO
              </span>
            </div>
            <div className="col-span-5 flex items-center justify-center">
              <span className="font-display font-extrabold text-[12pt] tracking-widest text-[#FB5902]">
                FROM
              </span>
            </div>
          </div>

          {/* Row 2: Recipient Name | Brandex Logo */}
          <div
            className="grid grid-cols-12 border-b-[2pt] border-[#6A1ED8] shrink-0"
            style={{ height: '26mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#6A1ED8] px-4 flex items-center">
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${namePt}pt` }}
                className="font-extrabold uppercase tracking-tight text-[#270A54] leading-tight line-clamp-2 break-words"
              >
                {item.recipientName || 'RECIPIENT NAME'}
              </div>
            </div>
            <div className="col-span-5 p-2 flex items-center justify-center bg-white overflow-hidden">
              <img
                src={logoSrc}
                alt={options.customLogoName || 'Brandex'}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>

          {/* Row 3: Recipient Address + Vibrant Orange City | Sender Logo + Address */}
          <div className="grid grid-cols-12 border-b-[2pt] border-[#6A1ED8] flex-1 min-h-0">
            <div className="col-span-7 border-r-[2pt] border-[#6A1ED8] bg-[#F4EEFD] px-4 py-2.5 flex flex-col justify-center overflow-hidden">
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${addressPt}pt` }}
                className="font-bold text-[#270A54] leading-[1.3] whitespace-pre-line break-words"
              >
                {item.recipientAddress || 'Recipient Street / Office Address'}
              </div>
              {item.recipientCity && (
                <div
                  style={{ fontFamily: cssFontFamily, fontSize: `${cityPt}pt` }}
                  className="mt-1 font-extrabold leading-none text-[#FB5902] tracking-tight"
                >
                  {item.recipientCity}
                </div>
              )}
            </div>
            <div className="col-span-5 bg-white px-3.5 py-2 flex flex-col items-center justify-center text-center overflow-hidden gap-1.5">
              {showLogoInFrom && (
                <div className="flex items-center justify-center h-[8mm] w-full shrink-0">
                  <img
                    src={logoSrc}
                    alt="FROM Logo"
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-[44mm] object-contain"
                  />
                </div>
              )}
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${senderPt}pt` }}
                className="font-bold uppercase text-[#270A54] leading-[1.28] whitespace-pre-line break-words"
              >
                {item.senderAddress}
              </div>
              {showAccountLabel && (
                <div className="w-full max-w-[66mm] rounded border border-[#FB5902] bg-[#FFF3EC] px-2.5 py-1 text-left border-l-[3pt] border-l-[#6A1ED8] shrink-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 leading-none">
                    <span className="text-[6pt] font-extrabold uppercase tracking-wider text-[#6A1ED8] truncate">
                      {accountLabel}
                    </span>
                    {accountTitle && (
                      <span className="text-[5.8pt] font-semibold text-slate-600 truncate max-w-[34mm]">
                        {accountTitle}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[8.5pt] font-bold text-[#270A54] tabular-nums tracking-tight truncate">
                    {accountNumber}
                  </div>
                </div>
              )}
              {options.showPostalRefBadge && (item.serialRefs.length > 0 || item.chequeNos.length > 0) && (
                <div className="font-mono text-[7.2pt] font-semibold text-slate-500">
                  {item.serialRefs.length > 0 ? `S# ${item.serialRefs.join(', ')}` : ''}
                  {item.chequeNos.length > 0 ? ` · ${item.chequeNos.join(', ')}` : ''}
                </div>
              )}
            </div>
          </div>

          {/* Row 4: Phone Numbers */}
          <div
            className={`grid grid-cols-12 shrink-0 ${showAccountRibbon || showBottom ? 'border-b-[2pt] border-[#6A1ED8]' : ''}`}
            style={{ height: '17mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#6A1ED8] grid grid-cols-12">
              <div className="col-span-3 border-r-[2pt] border-[#6A1ED8] bg-[#FFF3EC] flex items-center justify-center">
                <div className="w-9 h-9 rounded-full border-[2pt] border-[#FB5902] flex items-center justify-center text-[#FB5902]">
                  <Phone className="w-4 h-4 fill-[#FB5902]" />
                </div>
              </div>
              <div className="col-span-9 px-3 flex items-center justify-center">
                <span
                  style={{ fontFamily: cssFontFamily, fontSize: `${phonePt}pt` }}
                  className="font-bold tracking-wide text-[#270A54] tabular-nums"
                >
                  {item.recipientPhone || '-'}
                </span>
              </div>
            </div>
            <div className="col-span-5 grid grid-cols-12">
              <div className="col-span-4 border-r-[2pt] border-[#6A1ED8] bg-[#F4EEFD] flex items-center justify-center">
                <div className="w-9 h-9 rounded-full border-[2pt] border-[#6A1ED8] flex items-center justify-center text-[#6A1ED8]">
                  <Phone className="w-4 h-4 fill-[#6A1ED8]" />
                </div>
              </div>
              <div className="col-span-8 px-2 flex items-center justify-center">
                <span
                  style={{ fontFamily: cssFontFamily, fontSize: `${senderPhonePt}pt` }}
                  className="font-bold tracking-wide text-[#270A54] tabular-nums"
                >
                  {item.senderPhone || '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Account Number Ribbon (Fixed 8.5mm full-width band) */}
          {showAccountRibbon && (
            <div
              className={`shrink-0 bg-[#6A1ED8] text-white px-4 flex items-center justify-center gap-2.5 overflow-hidden ${
                showBottom ? 'border-b-[1.8pt] border-b-[#FB5902]' : ''
              }`}
              style={{ height: '8.5mm' }}
            >
              <span className="text-[7.2pt] font-extrabold uppercase tracking-widest text-[#FFBE99] whitespace-nowrap shrink-0">
                {accountLabel}
              </span>
              <span className="font-mono text-[10.5pt] font-bold tracking-wider text-white tabular-nums whitespace-nowrap">
                {accountNumber}
              </span>
              {accountTitle && (
                <>
                  <span className="text-[#FB5902] text-[9pt] shrink-0 font-bold">|</span>
                  <span className="text-[7.5pt] font-semibold uppercase tracking-wide text-[#F4EEFD] truncate">
                    {accountTitle}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Row 5 (Optional, Fixed Height 22mm): HIGH-VISIBILITY Enclosed Items List & Larger Thumbnails */}
          {showBottom && (
            <div
              className="shrink-0 bg-[#FFF8F4] px-3.5 py-1.5 flex items-center justify-start gap-3.5 overflow-hidden border-t-[1.5pt] border-t-[#FB5902]"
              style={{ height: '22mm' }}
            >
              {showImages && (
                <div className="flex items-center gap-2 shrink-0 max-w-[60%] overflow-hidden">
                  {bottomImages.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-md border-[1.4pt] border-[#6A1ED8]/55 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs"
                      style={{ width: '16mm', height: '16mm', padding: '0.8mm' }}
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  ))}
                </div>
              )}
              {showText && (
                <div className="flex-1 min-w-0 overflow-hidden flex flex-col justify-center">
                  <span className="text-[6.8pt] font-extrabold uppercase tracking-widest text-[#FB5902] leading-none mb-0.5">
                    Enclosed Items
                  </span>
                  <div
                    style={{ fontFamily: cssFontFamily }}
                    className={`text-[9.8pt] font-extrabold text-[#270A54] leading-[1.22] overflow-hidden line-clamp-3 break-words ${
                      showImages ? 'text-left' : 'text-center'
                    }`}
                  >
                    {bottomText}
                  </div>
                </div>
              )}
              {hasBottomPlaceholder && (
                <span className="text-[8.5pt] text-[#6A1ED8]/70 font-medium italic truncate mx-auto">
                  Enclosed items footer enabled — add item list text or upload larger thumbnail images
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Bank Remittance Dispatch Slip Style (Brandex Crimson & Gold theme)
  return (
    <div
      className="bg-white relative box-border flex flex-col justify-between"
      style={{
        width: '210mm',
        height: '148.5mm',
        padding: '9mm 11mm',
        fontFamily: cssFontFamily,
      }}
    >
      <div className="w-full h-full border-[1.2pt] border-[#270A54] flex flex-col justify-between overflow-hidden">
        {/* Header Bar */}
        <div
          className="bg-[#6A1ED8] text-white px-4 flex items-center justify-between shrink-0 border-b-[1.5pt] border-[#FB5902]"
          style={{ height: '12mm' }}
        >
          <span className="font-display font-bold text-[9.5pt] tracking-wide truncate">
            {options.labelHeaderTitle}
          </span>
          <span className="font-mono font-semibold text-[9.5pt] shrink-0 pl-3 text-[#FFBE99]">
            {item.titleTag}
          </span>
        </div>

        {/* TO / FROM Band */}
        <div className="grid grid-cols-12 border-b border-slate-300" style={{ height: '38mm' }}>
          <div className="col-span-7 p-3 border-r border-slate-300 flex flex-col justify-between">
            <div>
              <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
                Dispatch To (Destination Branch)
              </div>
              <div className="mt-1 text-[10.5pt] font-bold text-slate-900 leading-tight">
                Meezan Bank Limited
              </div>
              <div className="mt-0.5 text-[12.5pt] font-bold text-[#6A1ED8] leading-tight truncate">
                {item.branch}
              </div>
              <div className="mt-1 text-[8.5pt] text-slate-800 truncate">
                Attn: {item.attention || 'Branch Operations / Remittance Desk'}
              </div>
            </div>
            {options.showDateAndSerial && (
              <div className="text-[8.2pt] font-mono text-slate-500">
                Date: {item.date || '-'} · Mode: {item.modeOfTransaction}
              </div>
            )}
          </div>

          <div className="col-span-5 p-3 flex flex-col justify-between">
            <div>
              <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
                From (Applicant / Sender)
              </div>
              <div className="mt-1 text-[9.5pt] font-bold text-slate-900 leading-snug line-clamp-2">
                {item.senderName || 'BRANDEX LAW ASSOCIATES'}
              </div>
              {item.senderAddress && (
                <div className="mt-0.5 text-[8.2pt] text-slate-700 leading-snug line-clamp-2">
                  {item.senderAddress}
                </div>
              )}
            </div>
            {item.senderPhone && (
              <div className="text-[8.2pt] font-mono text-slate-600">
                Tel: {item.senderPhone}
              </div>
            )}
          </div>
        </div>

        {/* Instrument & Amount Band */}
        <div
          className="bg-[#F7F5FB] border-b border-slate-300 px-3.5 py-2.5 flex flex-col justify-between"
          style={{ height: '38mm' }}
        >
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-5">
              <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
                Cheque / Instrument No.
              </div>
              <div className="mt-0.5 font-mono font-bold text-[12pt] text-slate-900 truncate">
                {item.chequeNos.join(', ') || '-'}
              </div>
            </div>
            <div className="col-span-3">
              <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
                Serial Ref (S#)
              </div>
              <div className="mt-0.5 font-mono font-semibold text-[11pt] text-slate-900 truncate">
                {item.serialRefs.join(', ') || '-'}
              </div>
            </div>
            <div className="col-span-4 text-right">
              <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
                Amount
              </div>
              <div className="mt-0.5 font-mono font-bold text-[12pt] text-[#6A1ED8] truncate">
                {item.totalAmountFormatted}
              </div>
            </div>
          </div>

          {options.showAmountWords && item.amountWordsSummary && (
            <div className="text-[8.8pt] text-slate-900 truncate">
              <span className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase mr-2">
                Amount in Words:
              </span>
              <span className="font-semibold">{item.amountWordsSummary}</span>
            </div>
          )}

          <div className="text-[8pt] text-slate-600 truncate">
            Remarks: {item.remarks || '-'}
          </div>
        </div>

        {/* Bottom Band: Enclosures + Receiver Acknowledgement */}
        <div className="grid grid-cols-12 flex-1">
          <div className="col-span-7 p-3 border-r border-slate-300">
            {options.showEnclosureChecklist && (
              <>
                <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase mb-1.5">
                  Enclosures Checklist
                </div>
                <div className="space-y-1.5">
                  {options.enclosures.slice(0, 3).map((enc, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[8.2pt] text-slate-800">
                      <span className="inline-block w-3 h-3 border border-slate-900 shrink-0" />
                      <span className="truncate">{enc}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="col-span-5 p-3 flex flex-col justify-between">
            <div className="text-[7.2pt] font-bold tracking-wide text-slate-500 uppercase">
              Received By / Bank Stamp
            </div>
            <div className="pt-4">
              <div className="border-t border-slate-400 pt-1 text-[7pt] text-slate-500 truncate">
                {options.customFooterNote || 'Signature & Date'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
