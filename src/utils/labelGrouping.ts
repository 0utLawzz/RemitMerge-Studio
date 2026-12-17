import { formatAmountNumber, parseNumericAmount } from '../data/defaultData';
import { BatchDefaults, LabelOptions, RemittanceRecord } from '../types';

export interface DispatchLabelItem {
  id: string;
  titleTag: string;
  branch: string;
  date: string;
  serialRefs: string[];
  chequeNos: string[];
  totalAmountFormatted: string;
  amountWordsSummary: string;
  recordCount: number;
  modeOfTransaction: string;
  currency: string;
  senderName: string;
  senderAddress: string;
  senderPhone: string;
  attention: string;
  remarks: string;
}

export function buildDispatchLabels(
  records: RemittanceRecord[],
  defaults: BatchDefaults,
  options: LabelOptions
): DispatchLabelItem[] {
  const active = records.filter((r) => r.selected);
  if (active.length === 0) return [];

  if (options.groupingMode === 'per-record') {
    return active.map((rec) => {
      const currency = rec.currency ?? defaults.currency;
      const mode = rec.modeOfTransaction ?? defaults.modeOfTransaction;
      const amtFmt = formatAmountNumber(rec.amountFigure, true);
      return {
        id: `lbl-${rec.id}`,
        titleTag: `S# ${rec.serialNo}`,
        branch: rec.branch || 'Branch Not Specified',
        date: rec.formDate || rec.chequeDate,
        serialRefs: [rec.serialNo],
        chequeNos: rec.chequeNo ? [rec.chequeNo] : [],
        totalAmountFormatted: `${currency} ${amtFmt}/-`,
        amountWordsSummary: rec.amountWords ? `${rec.amountWords} Only` : '',
        recordCount: 1,
        modeOfTransaction: mode,
        currency,
        senderName: defaults.accountTitle || defaults.senderOfficeName,
        senderAddress: defaults.senderAddress,
        senderPhone: defaults.senderPhone,
        attention: defaults.dispatchAttention,
        remarks: rec.remarks || defaults.dispatchRemarks,
      };
    });
  }

  // Group by Cheque No + Branch
  const groups = new Map<string, RemittanceRecord[]>();
  for (const rec of active) {
    const key = `${rec.chequeNo.trim()}||${rec.branch.trim()}`;
    const existing = groups.get(key) ?? [];
    existing.push(rec);
    groups.set(key, existing);
  }

  const items: DispatchLabelItem[] = [];
  let idx = 1;
  for (const [, groupRows] of groups.entries()) {
    const first = groupRows[0];
    const currency = first.currency ?? defaults.currency;
    const mode = first.modeOfTransaction ?? defaults.modeOfTransaction;
    const total = groupRows.reduce((sum, r) => sum + parseNumericAmount(r.amountFigure), 0);
    const serialRefs = groupRows.map((r) => r.serialNo).filter(Boolean);
    const chequeNos = Array.from(new Set(groupRows.map((r) => r.chequeNo).filter(Boolean)));
    const uniqueWords = Array.from(new Set(groupRows.map((r) => r.amountWords).filter(Boolean)));

    items.push({
      id: `lbl-grp-${idx++}`,
      titleTag: `Batch ${serialRefs.length} Forms`,
      branch: first.branch || 'Branch Not Specified',
      date: first.formDate || first.chequeDate,
      serialRefs,
      chequeNos,
      totalAmountFormatted: `${currency} ${total.toLocaleString('en-PK')}/-`,
      amountWordsSummary:
        uniqueWords.length === 1 && groupRows.length === 1
          ? `${uniqueWords[0]} Only`
          : `${groupRows.length} Remittance Forms · Combined Total ${currency} ${total.toLocaleString('en-PK')}/-`,
      recordCount: groupRows.length,
      modeOfTransaction: mode,
      currency,
      senderName: defaults.accountTitle || defaults.senderOfficeName,
      senderAddress: defaults.senderAddress,
      senderPhone: defaults.senderPhone,
      attention: defaults.dispatchAttention,
      remarks: defaults.dispatchRemarks,
    });
  }
  return items;
}
