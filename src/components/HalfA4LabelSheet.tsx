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
      BRANDEX_LOGOS['modern-horizontal'].src;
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

    return (
      <div
        className="bg-white relative box-border flex flex-col justify-between"
        style={{
          width: '210mm',
          height: '148.5mm',
          padding: '10mm 12mm',
        }}
      >
        <div className="w-full h-full border-[2.4pt] border-[#5B1020] flex flex-col overflow-hidden bg-white">
          {/* Row 1: TO | FROM */}
          <div
            className="grid grid-cols-12 border-b-[2pt] border-[#5B1020] shrink-0"
            style={{ height: '11mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#5B1020] flex items-center justify-center">
              <span className="font-display font-bold text-[12.5pt] tracking-wide text-[#5B1020]">
                TO
              </span>
            </div>
            <div className="col-span-5 flex items-center justify-center">
              <span className="font-display font-bold text-[12.5pt] tracking-wide text-[#5B1020]">
                FROM
              </span>
            </div>
          </div>

          {/* Row 2: Recipient Name | Brandex Logo */}
          <div
            className="grid grid-cols-12 border-b-[2pt] border-[#5B1020] shrink-0"
            style={{ height: '28mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#5B1020] px-4 flex items-center">
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${namePt}pt` }}
                className="font-extrabold uppercase tracking-tight text-[#141B4D] leading-tight line-clamp-2 break-words"
              >
                {item.recipientName || 'RECIPIENT NAME'}
              </div>
            </div>
            <div className="col-span-5 p-2 flex items-center justify-center bg-white overflow-hidden">
              <img
                src={logoSrc}
                alt={options.customLogoName || 'Brandex Law Associates'}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>

          {/* Row 3: Recipient Address + Red City | Sender Address */}
          <div className="grid grid-cols-12 border-b-[2pt] border-[#5B1020] flex-1 min-h-0">
            <div className="col-span-7 border-r-[2pt] border-[#5B1020] bg-[#FDF0F0] px-4 py-3 flex flex-col justify-center overflow-hidden">
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${addressPt}pt` }}
                className="font-bold text-[#5B1020] leading-[1.32] whitespace-pre-line break-words"
              >
                {item.recipientAddress || 'Recipient Street / Office Address'}
              </div>
              {item.recipientCity && (
                <div
                  style={{ fontFamily: cssFontFamily, fontSize: `${cityPt}pt` }}
                  className="mt-1 font-extrabold leading-none text-[#CC1D24] tracking-tight"
                >
                  {item.recipientCity}
                </div>
              )}
            </div>
            <div className="col-span-5 bg-white px-4 py-2.5 flex flex-col items-center justify-center text-center overflow-hidden gap-2">
              <div
                style={{ fontFamily: cssFontFamily, fontSize: `${senderPt}pt` }}
                className="font-bold uppercase text-[#5B1020] leading-[1.32] whitespace-pre-line break-words"
              >
                {item.senderAddress}
              </div>
              {showAccountLabel && (
                <div className="w-full max-w-[66mm] rounded border border-[#C59B38] bg-[#FDF8F8] px-2.5 py-1.5 text-left border-l-[3pt] border-l-[#7A1424] shrink-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 leading-none">
                    <span className="text-[6.2pt] font-bold uppercase tracking-wider text-[#7A1424] truncate">
                      {accountLabel}
                    </span>
                    {accountTitle && (
                      <span className="text-[6pt] font-semibold text-slate-600 truncate max-w-[34mm]">
                        {accountTitle}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[8.8pt] font-bold text-[#141B4D] tabular-nums tracking-tight truncate">
                    {accountNumber}
                  </div>
                </div>
              )}
              {options.showPostalRefBadge && (item.serialRefs.length > 0 || item.chequeNos.length > 0) && (
                <div className="font-mono text-[7.5pt] font-semibold text-slate-500">
                  {item.serialRefs.length > 0 ? `S# ${item.serialRefs.join(', ')}` : ''}
                  {item.chequeNos.length > 0 ? ` · ${item.chequeNos.join(', ')}` : ''}
                </div>
              )}
            </div>
          </div>

          {/* Row 4: Phone Numbers */}
          <div
            className={`grid grid-cols-12 shrink-0 ${showAccountRibbon || showBottom ? 'border-b-[2pt] border-[#5B1020]' : ''}`}
            style={{ height: '19mm' }}
          >
            <div className="col-span-7 border-r-[2pt] border-[#5B1020] grid grid-cols-12">
              <div className="col-span-3 border-r-[2pt] border-[#5B1020] flex items-center justify-center">
                <div className="w-10 h-10 rounded-full border-[2pt] border-slate-900 flex items-center justify-center text-slate-900">
                  <Phone className="w-5 h-5 fill-slate-900" />
                </div>
              </div>
              <div className="col-span-9 px-3 flex items-center justify-center">
                <span
                  style={{ fontFamily: cssFontFamily, fontSize: `${phonePt}pt` }}
                  className="font-bold tracking-wide text-[#5B1020] tabular-nums"
                >
                  {item.recipientPhone || '-'}
                </span>
              </div>
            </div>
            <div className="col-span-5 grid grid-cols-12">
              <div className="col-span-4 border-r-[2pt] border-[#5B1020] flex items-center justify-center">
                <div className="w-10 h-10 rounded-full border-[2pt] border-slate-900 flex items-center justify-center text-slate-900">
                  <Phone className="w-5 h-5 fill-slate-900" />
                </div>
              </div>
              <div className="col-span-8 px-2 flex items-center justify-center">
                <span
                  style={{ fontFamily: cssFontFamily, fontSize: `${senderPhonePt}pt` }}
                  className="font-bold tracking-wide text-[#5B1020] tabular-nums"
                >
                  {item.senderPhone || '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Account Number Ribbon (Fixed 8.5mm full-width band) */}
          {showAccountRibbon && (
            <div
              className={`shrink-0 bg-[#7A1424] text-white px-4 flex items-center justify-center gap-2.5 overflow-hidden border-t-[1pt] border-t-[#C59B38] ${
                showBottom ? 'border-b-[1.5pt] border-b-[#C59B38]' : ''
              }`}
              style={{ height: '8.5mm' }}
            >
              <span className="text-[7.2pt] font-bold uppercase tracking-widest text-[#FDE68A] whitespace-nowrap shrink-0">
                {accountLabel}
              </span>
              <span className="font-mono text-[10.5pt] font-bold tracking-wider text-white tabular-nums whitespace-nowrap">
                {accountNumber}
              </span>
              {accountTitle && (
                <>
                  <span className="text-[#C59B38] text-[9pt] shrink-0">|</span>
                  <span className="text-[7.5pt] font-semibold uppercase tracking-wide text-[#FDF8F8] truncate">
                    {accountTitle}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Row 5 (Optional, Fixed Height 14mm): Bottom Link / Text & Multi-Image Thumbnails */}
          {showBottom && (
            <div
              className="shrink-0 bg-[#FAF6F4] px-3 flex items-center justify-center gap-3 overflow-hidden"
              style={{ height: '14mm' }}
            >
              {showImages && (
                <div className="flex items-center gap-2 shrink-0 max-w-full overflow-hidden">
                  {bottomImages.map((img) => (
                    <div
                      key={img.id}
                      className="rounded border border-[#5B1020]/25 bg-white flex items-center justify-center overflow-hidden shrink-0"
                      style={{ width: '11mm', height: '10mm', padding: '0.6mm' }}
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
                <div
                  style={{ fontFamily: cssFontFamily }}
                  className={`text-[8.5pt] font-bold text-[#5B1020] leading-[1.2] overflow-hidden line-clamp-2 break-words min-w-0 ${
                    showImages ? 'text-left' : 'text-center'
                  }`}
                >
                  {bottomText}
                </div>
              )}
              {hasBottomPlaceholder && (
                <span className="text-[7.5pt] text-slate-400 italic truncate">
                  Bottom strip enabled — add text or upload thumbnail images in settings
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
      <div className="w-full h-full border-[1.2pt] border-[#5B1020] flex flex-col justify-between overflow-hidden">
        {/* Header Bar */}
        <div
          className="bg-[#7A1424] text-white px-4 flex items-center justify-between shrink-0 border-b-[1.5pt] border-[#C59B38]"
          style={{ height: '12mm' }}
        >
          <span className="font-display font-bold text-[9.5pt] tracking-wide truncate">
            {options.labelHeaderTitle}
          </span>
          <span className="font-mono font-semibold text-[9.5pt] shrink-0 pl-3 text-[#FDE68A]">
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
              <div className="mt-0.5 text-[12.5pt] font-bold text-[#7A1424] leading-tight truncate">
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
          className="bg-[#FDF8F8] border-b border-slate-300 px-3.5 py-2.5 flex flex-col justify-between"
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
              <div className="mt-0.5 font-mono font-bold text-[12pt] text-[#7A1424] truncate">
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
