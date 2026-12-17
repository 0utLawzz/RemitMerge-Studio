import React from 'react';
import { LabelOptions } from '../types';
import { DispatchLabelItem } from '../utils/labelGrouping';

interface HalfA4LabelCardProps {
  item: DispatchLabelItem;
  options: LabelOptions;
}

export const HalfA4LabelCard: React.FC<HalfA4LabelCardProps> = ({ item, options }) => {
  return (
    <div
      className="bg-white relative box-border flex flex-col justify-between"
      style={{
        width: '210mm',
        height: '148.5mm',
        padding: '9mm 11mm',
      }}
    >
      <div className="w-full h-full border-[1.2pt] border-slate-900 flex flex-col justify-between overflow-hidden">
        {/* Header Bar */}
        <div
          className="bg-[#7B1F4E] text-white px-4 flex items-center justify-between shrink-0"
          style={{ height: '12mm' }}
        >
          <span className="font-display font-bold text-[9.5pt] tracking-wide truncate">
            {options.labelHeaderTitle}
          </span>
          <span className="font-mono font-semibold text-[9.5pt] shrink-0 pl-3">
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
              <div className="mt-0.5 text-[12.5pt] font-bold text-[#7B1F4E] leading-tight truncate">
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
                {item.senderName || 'Official Remittance Desk'}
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
          className="bg-slate-50 border-b border-slate-300 px-3.5 py-2.5 flex flex-col justify-between"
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
              <div className="mt-0.5 font-mono font-bold text-[12pt] text-[#7B1F4E] truncate">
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
