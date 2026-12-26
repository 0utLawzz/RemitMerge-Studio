import {
  BatchDefaults,
  BrandexLogoKey,
  FieldPlacement,
  LabelOptions,
  PostalRecipient,
  PrintOptions,
  RemittanceRecord,
} from '../types';

export const DEFAULT_FRONT_IMAGE = '/assets/aistudio/Z-FRONT_page-0001_9c1d6f81.jpg';
export const DEFAULT_BACK_IMAGE = '/assets/aistudio/Z-BACK_page-0001_3d942f27.jpg';
export const DEFAULT_FRONT_PDF = '/assets/aistudio/Z-FRONT_dbb67d6a.pdf';
export const DEFAULT_BACK_PDF = '/assets/aistudio/Z-BACK_bf918623.pdf';

export const BRANDEX_ORANGE_MARK = '/assets/aistudio/brandex_mark_orange.png';

export const BRANDEX_LOGOS: Record<BrandexLogoKey, { label: string; src: string }> = {
  'brandex-purple-orange': {
    label: 'Brandex Purple & Orange (Primary)',
    src: '/assets/aistudio/brandex_logo_clean.png',
  },
  'modern-horizontal': {
    label: 'Brandex Horizontal (Get Legal)',
    src: '/assets/aistudio/Modern_legal_logo_design_bc5683fe_2K_ad76e4df.jpg',
  },
  'column-monogram': {
    label: 'Brandex Column Monogram',
    src: '/assets/aistudio/Law_firm_logo_design_583c7afe_2K_4ac954b0.jpg',
  },
  'round-badge': {
    label: 'Brandex Round Badge',
    src: '/assets/aistudio/Create_modern_round_badge_logo_e1e57fe6_2K_9b49396b.jpg',
  },
  'ornate-seal': {
    label: 'Brandex Gold & Crimson Seal',
    src: '/assets/aistudio/Law_firm_logo_seal_design_d9e7f995_2K_722d59d8.jpg',
  },
};

export const SAMPLE_CSV_TEXT = `DATE,AMOUNT (F),AMOUNT (WORDS),C NO,DATE,BRANCH,S#
08-Sep-26,18000,Eighteen Thousand Rupees,D-62170629,08-Sep-26,0337 - Thanda Pani Branch,1
08-Sep-26,18000,Eighteen Thousand Rupees,D-62170629,08-Sep-26,0337 - Thanda Pani Branch,2
08-Sep-26,18000,Eighteen Thousand Rupees,D-62170629,08-Sep-26,0337 - Thanda Pani Branch,3
08-Sep-26,18000,Eighteen Thousand Rupees,D-62170629,08-Sep-26,0337 - Thanda Pani Branch,4
08-Sep-26,15000,Fifteen Thousand Rupees,D-62170630,08-Sep-26,0337 - Thanda Pani Branch,5
08-Sep-26,15000,Fifteen Thousand Rupees,D-62170630,08-Sep-26,0337 - Thanda Pani Branch,6
08-Sep-26,15000,Fifteen Thousand Rupees,D-62170630,08-Sep-26,0337 - Thanda Pani Branch,7
08-Sep-26,15000,Fifteen Thousand Rupees,D-62170630,08-Sep-26,0337 - Thanda Pani Branch,8
08-Sep-26,9000,Nine Thousand Rupees,D-62170631,08-Sep-26,0337 - Thanda Pani Branch,9
08-Sep-26,9000,Nine Thousand Rupees,D-62170631,08-Sep-26,0337 - Thanda Pani Branch,10
08-Sep-26,9000,Nine Thousand Rupees,D-62170631,08-Sep-26,0337 - Thanda Pani Branch,11
08-Sep-26,6000,Six Thousand Rupees,D-62170632,08-Sep-26,0337 - Thanda Pani Branch,12
08-Sep-26,6000,Six Thousand Rupees,D-62170632,08-Sep-26,0337 - Thanda Pani Branch,13`;

export const DEFAULT_BATCH_DEFAULTS: BatchDefaults = {
  modeOfTransaction: 'PO',
  modeOtherText: '',
  currency: 'PKR',
  currencyOtherText: '',
  purpose: 'Other',
  purposeOtherText: 'Official Remittance / Vendor Settlement',
  beneficiaryName: '',
  beneficiaryContact: '',
  beneficiaryAddress: '',
  beneficiaryCity: '',
  beneficiaryCountry: 'Pakistan',
  beneficiaryId: '',
  companyNtn: '',
  accountTitle: '',
  accountCurrency: 'PKR',
  accountNumber14: '',
  authorizedPersonName: 'Muhammad Nadeem',
  authorizedPersonCnic: '37402-7362639-',
  senderOfficeName: 'BRANDEX LAW ASSOCIATES',
  senderAddress: 'ST NO 22, NEAR AL NAFEES HOSPITAL, OPPO THE SPIRIT SCHOOL, FARASH TOWN PHASE II, ISLAMABAD',
  senderPhone: '03360015004',
  dispatchAttention: 'Branch Operations Manager / Remittance Desk',
  dispatchRemarks: 'Handle with care · Official Remittance Instruments Enclosed',
};

// Calibrated to Meezan Bank Remittance Application Form (210mm x 297mm A4)
// yMm represents text baseline distance from top edge of A4 page.
export const DEFAULT_FIELD_PLACEMENTS: FieldPlacement[] = [
  {
    id: 'formDate',
    label: 'Form Date (Top)',
    group: 'header',
    xMm: 14.5,
    yMm: 29.2,
    fontSizePt: 9.5,
    maxWidthMm: 46,
    visible: true,
  },
  {
    id: 'branch',
    label: 'Branch Name and Code',
    group: 'header',
    xMm: 102.0,
    yMm: 29.2,
    fontSizePt: 9.5,
    maxWidthMm: 95,
    visible: true,
  },
  {
    id: 'modeCheck',
    label: 'Mode of Transaction Checkmark',
    group: 'checkbox',
    xMm: 41.3,
    yMm: 61.3,
    fontSizePt: 10,
    visible: true,
    isCheckmark: true,
  },
  {
    id: 'currencyCheck',
    label: 'Remitting Currency Checkmark',
    group: 'checkbox',
    xMm: 41.3,
    yMm: 72.4,
    fontSizePt: 10,
    visible: true,
    isCheckmark: true,
  },
  {
    id: 'amountFigure',
    label: 'Amount (in figure)',
    group: 'remittance',
    xMm: 36.5,
    yMm: 78.9,
    fontSizePt: 10,
    maxWidthMm: 155,
    visible: true,
  },
  {
    id: 'amountWords',
    label: 'Amount (in words)',
    group: 'remittance',
    xMm: 36.5,
    yMm: 85.1,
    fontSizePt: 9.5,
    maxWidthMm: 160,
    visible: true,
  },
  {
    id: 'purposeCheck',
    label: 'Purpose Checkmark',
    group: 'checkbox',
    xMm: 41.3,
    yMm: 95.7,
    fontSizePt: 10,
    visible: true,
    isCheckmark: true,
  },
  {
    id: 'purposeOtherText',
    label: 'Purpose Other Details',
    group: 'remittance',
    xMm: 75.5,
    yMm: 95.7,
    fontSizePt: 8.5,
    maxWidthMm: 120,
    visible: true,
  },
  {
    id: 'beneficiaryName',
    label: 'Beneficiary Name',
    group: 'beneficiary',
    xMm: 18.0,
    yMm: 109.5,
    fontSizePt: 9.5,
    maxWidthMm: 120,
    visible: true,
  },
  {
    id: 'beneficiaryContact',
    label: 'Beneficiary Contact',
    group: 'beneficiary',
    xMm: 168.0,
    yMm: 109.5,
    fontSizePt: 9,
    maxWidthMm: 34,
    visible: true,
  },
  {
    id: 'beneficiaryAddress',
    label: 'Beneficiary Address',
    group: 'beneficiary',
    xMm: 20.0,
    yMm: 114.9,
    fontSizePt: 8.5,
    maxWidthMm: 90,
    visible: true,
  },
  {
    id: 'beneficiaryCity',
    label: 'Beneficiary City',
    group: 'beneficiary',
    xMm: 122.0,
    yMm: 114.9,
    fontSizePt: 9,
    maxWidthMm: 32,
    visible: true,
  },
  {
    id: 'beneficiaryCountry',
    label: 'Beneficiary Country',
    group: 'beneficiary',
    xMm: 168.0,
    yMm: 114.9,
    fontSizePt: 9,
    maxWidthMm: 34,
    visible: true,
  },
  {
    id: 'beneficiaryId',
    label: 'Individual ID / CNIC',
    group: 'beneficiary',
    xMm: 67.5,
    yMm: 120.4,
    fontSizePt: 9,
    maxWidthMm: 130,
    visible: true,
  },
  {
    id: 'companyNtn',
    label: 'Company NTN / Reg No',
    group: 'beneficiary',
    xMm: 65.0,
    yMm: 125.9,
    fontSizePt: 9,
    maxWidthMm: 132,
    visible: true,
  },
  {
    id: 'accountTitle',
    label: 'Account Title',
    group: 'applicant',
    xMm: 28.0,
    yMm: 185.6,
    fontSizePt: 9.5,
    maxWidthMm: 122,
    visible: true,
  },
  {
    id: 'accountCurrency',
    label: 'Account Currency',
    group: 'applicant',
    xMm: 171.5,
    yMm: 185.6,
    fontSizePt: 9.5,
    maxWidthMm: 28,
    visible: true,
  },
  {
    id: 'accountNumber14',
    label: 'Account Number (14 Digits)',
    group: 'applicant',
    xMm: 47.6,
    yMm: 192.3,
    fontSizePt: 10,
    boxPitchMm: 4.02,
    boxGapAfterIndex: 4,
    boxGapMm: 1.75,
    visible: true,
  },
  {
    id: 'chequeNo',
    label: 'Cheque Number',
    group: 'applicant',
    xMm: 132.0,
    yMm: 192.2,
    fontSizePt: 9.5,
    maxWidthMm: 28,
    visible: true,
  },
  {
    id: 'chequeDate',
    label: 'Cheque Dated',
    group: 'applicant',
    xMm: 170.5,
    yMm: 192.2,
    fontSizePt: 9.5,
    maxWidthMm: 30,
    visible: true,
  },
  {
    id: 'authorizedPersonName',
    label: 'Authorized Person Name',
    group: 'applicant',
    xMm: 27.5,
    yMm: 234.0,
    fontSizePt: 9.5,
    maxWidthMm: 102,
    visible: true,
  },
  {
    id: 'authorizedPersonCnic',
    label: 'Authorized Person CNIC',
    group: 'applicant',
    xMm: 37.5,
    yMm: 239.7,
    fontSizePt: 9,
    maxWidthMm: 56,
    visible: true,
  },
  {
    id: 'serialNoTag',
    label: 'Serial Ref (S#) Corner Stamp',
    group: 'header',
    xMm: 184.0,
    yMm: 24.5,
    fontSizePt: 8,
    maxWidthMm: 20,
    visible: false,
  },
];

// Exact checkbox coordinates for Mode, Currency, and Purpose on Meezan form
export const MODE_CHECKBOX_POSITIONS: Record<string, { xMm: number; yMm: number }> = {
  PO: { xMm: 41.3, yMm: 61.3 },
  RTGS: { xMm: 88.0, yMm: 61.3 },
  FTT: { xMm: 119.3, yMm: 61.3 },
  FDD: { xMm: 41.3, yMm: 65.9 },
  Other: { xMm: 119.3, yMm: 65.9 },
};

export const CURRENCY_CHECKBOX_POSITIONS: Record<string, { xMm: number; yMm: number }> = {
  PKR: { xMm: 41.3, yMm: 72.4 },
  USD: { xMm: 57.1, yMm: 72.4 },
  GBP: { xMm: 73.2, yMm: 72.4 },
  EUR: { xMm: 88.5, yMm: 72.4 },
  AED: { xMm: 104.2, yMm: 72.4 },
  CAD: { xMm: 119.3, yMm: 72.4 },
  JPY: { xMm: 134.8, yMm: 72.4 },
  AUD: { xMm: 150.8, yMm: 72.4 },
  Other: { xMm: 167.5, yMm: 72.4 },
};

export const PURPOSE_CHECKBOX_POSITIONS: Record<string, { xMm: number; yMm: number }> = {
  Education: { xMm: 41.3, yMm: 91.0 },
  FamilySupport: { xMm: 73.2, yMm: 91.0 },
  Medical: { xMm: 134.8, yMm: 91.0 },
  Other: { xMm: 41.3, yMm: 95.7 },
};

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  includeBackground: true,
  includeBackPage: false,
  globalOffsetXMm: 0,
  globalOffsetYMm: 0,
  textColor: '#0F172A',
  boldText: true,
  formatAmountsWithCommas: true,
  uppercaseText: false,
  dateFormatDDMMMYYYY: true,
  fontFamily: 'helvetica',
  fontScale: 1,
  customFontId: null,
};

export const DEFAULT_LABEL_OPTIONS: LabelOptions = {
  labelStyle: 'postal-tag',
  postalSource: 'custom',
  brandexLogo: 'brandex-purple-orange',
  customLogoDataUrl: null,
  customLogoName: null,
  showLogoInFromField: true,
  layoutMode: 'two-up-a4',
  groupingMode: 'per-record',
  showCutLine: true,
  showAmountWords: true,
  showEnclosureChecklist: true,
  showDateAndSerial: true,
  showPostalRefBadge: false,
  labelHeaderTitle: 'OFFICIAL DISPATCH SLIP — REMITTANCE APPLICATION',
  customFooterNote: 'Please verify enclosed cheque & serial reference upon receipt.',
  enclosures: ['Remittance Application Form (Signed)', 'Original Cheque / Instrument', 'Applicant ID / Authority Letter'],
  fontFamily: 'helvetica',
  customFontId: null,
  postalFontScale: 1,
  postalNameSizePt: 20,
  postalAddressSizePt: 12,
  postalCitySizePt: 18,
  postalSenderSizePt: 10,
  postalPhoneSizePt: 14.5,
  showPostalBottomStrip: false,
  postalBottomMode: 'both',
  postalBottomText: '',
  postalBottomImages: [],
  showAccountTag: false,
  accountTagStyle: 'ribbon',
  accountTagLabel: 'A/C NO.',
  accountTagNumber: '',
  accountTagTitle: '',
  showClientRibbon: false,
  clientRibbonText: '',
  clientRibbonColor: 'orange',
};

export const DEFAULT_POSTAL_RECIPIENTS: PostalRecipient[] = [
  {
    id: 'postal-1',
    name: 'ATA UR REHMAN',
    address: 'Al Mehmod Engineering Opp. Shalimar Town, Near Ahsan Marriage Hall, Alipur Chowk, G.T. Road,',
    city: 'Gujranwala',
    phone: '03338888002',
    selected: true,
  },
];

export function formatAmountNumber(raw: string, withCommas: boolean): string {
  const cleaned = raw.replace(/,/g, '').trim();
  const num = Number(cleaned);
  if (!cleaned || Number.isNaN(num)) return raw;
  return withCommas ? num.toLocaleString('en-PK') : cleaned;
}

export function parseNumericAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateDDMMMYYYY(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Match DD-MMM-YY or DD-MMM-YYYY (e.g. 08-Sep-26 or 8-Sep-2026)
  const textMonthMatch = trimmed.match(/^(\d{1,2})[-/\s]([A-Za-z]{3,})[-/\s](\d{2,4})$/);
  if (textMonthMatch) {
    const day = textMonthMatch[1].padStart(2, '0');
    const monRaw = textMonthMatch[2].slice(0, 3).toLowerCase();
    const monIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === monRaw);
    const mon = monIdx >= 0 ? MONTHS_SHORT[monIdx] : textMonthMatch[2].slice(0, 3);
    const yr = textMonthMatch[3].length === 2 ? `20${textMonthMatch[3]}` : textMonthMatch[3];
    return `${day}-${mon}-${yr}`;
  }

  // Match YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const yr = isoMatch[1];
    const monIdx = Number(isoMatch[2]) - 1;
    const day = isoMatch[3].padStart(2, '0');
    if (monIdx >= 0 && monIdx < 12) {
      return `${day}-${MONTHS_SHORT[monIdx]}-${yr}`;
    }
  }

  // Match DD/MM/YYYY or DD-MM-YY
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const monIdx = Number(dmyMatch[2]) - 1;
    const yr = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
    if (monIdx >= 0 && monIdx < 12) {
      return `${day}-${MONTHS_SHORT[monIdx]}-${yr}`;
    }
  }

  return trimmed;
}

export function resolveRecordFieldValue(
  record: RemittanceRecord,
  defaults: BatchDefaults,
  fieldId: string,
  printOptions: PrintOptions
): string {
  const applyCase = (val: string) => (printOptions.uppercaseText ? val.toUpperCase() : val);

  switch (fieldId) {
    case 'formDate': {
      const formatted = printOptions.dateFormatDDMMMYYYY
        ? formatDateDDMMMYYYY(record.formDate)
        : record.formDate;
      return applyCase(formatted);
    }
    case 'branch':
      return applyCase(record.branch);
    case 'amountFigure': {
      const formatted = formatAmountNumber(record.amountFigure, printOptions.formatAmountsWithCommas);
      return formatted ? `${formatted}/-` : '';
    }
    case 'amountWords':
      return applyCase(record.amountWords ? `${record.amountWords} Only` : '');
    case 'purposeOtherText': {
      const purpose = record.purpose ?? defaults.purpose;
      if (purpose !== 'Other') return '';
      return applyCase(record.purposeOther ?? defaults.purposeOtherText);
    }
    case 'beneficiaryName':
      return applyCase(record.beneficiaryName ?? defaults.beneficiaryName);
    case 'beneficiaryContact':
      return applyCase(record.beneficiaryContact ?? defaults.beneficiaryContact);
    case 'beneficiaryAddress':
      return applyCase(record.beneficiaryAddress ?? defaults.beneficiaryAddress);
    case 'beneficiaryCity':
      return applyCase(record.beneficiaryCity ?? defaults.beneficiaryCity);
    case 'beneficiaryCountry':
      return applyCase(record.beneficiaryCountry ?? defaults.beneficiaryCountry);
    case 'beneficiaryId':
      return applyCase(record.beneficiaryId ?? defaults.beneficiaryId);
    case 'companyNtn':
      return applyCase(record.companyNtn ?? defaults.companyNtn);
    case 'accountTitle':
      return applyCase(record.accountTitle ?? defaults.accountTitle);
    case 'accountCurrency':
      return applyCase(defaults.accountCurrency || defaults.currency);
    case 'accountNumber14':
      return (record.accountNumber ?? defaults.accountNumber14).replace(/\D/g, '').slice(0, 14);
    case 'chequeNo':
      return applyCase(record.chequeNo);
    case 'chequeDate':
      return applyCase(record.chequeDate);
    case 'authorizedPersonName':
      return applyCase(defaults.authorizedPersonName);
    case 'authorizedPersonCnic':
      return applyCase(defaults.authorizedPersonCnic);
    case 'serialNoTag':
      return record.serialNo ? `S# ${record.serialNo}` : '';
    default:
      return '';
  }
}

export function createInitialSampleRecords(): RemittanceRecord[] {
  return [
    { id: 'rec-1', serialNo: '1', formDate: '08-Sep-26', amountFigure: '18000', amountWords: 'Eighteen Thousand Rupees', chequeNo: 'D-62170629', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-2', serialNo: '2', formDate: '08-Sep-26', amountFigure: '18000', amountWords: 'Eighteen Thousand Rupees', chequeNo: 'D-62170629', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-3', serialNo: '3', formDate: '08-Sep-26', amountFigure: '18000', amountWords: 'Eighteen Thousand Rupees', chequeNo: 'D-62170629', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-4', serialNo: '4', formDate: '08-Sep-26', amountFigure: '18000', amountWords: 'Eighteen Thousand Rupees', chequeNo: 'D-62170629', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-5', serialNo: '5', formDate: '08-Sep-26', amountFigure: '15000', amountWords: 'Fifteen Thousand Rupees', chequeNo: 'D-62170630', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-6', serialNo: '6', formDate: '08-Sep-26', amountFigure: '15000', amountWords: 'Fifteen Thousand Rupees', chequeNo: 'D-62170630', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-7', serialNo: '7', formDate: '08-Sep-26', amountFigure: '15000', amountWords: 'Fifteen Thousand Rupees', chequeNo: 'D-62170630', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-8', serialNo: '8', formDate: '08-Sep-26', amountFigure: '15000', amountWords: 'Fifteen Thousand Rupees', chequeNo: 'D-62170630', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-9', serialNo: '9', formDate: '08-Sep-26', amountFigure: '9000', amountWords: 'Nine Thousand Rupees', chequeNo: 'D-62170631', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-10', serialNo: '10', formDate: '08-Sep-26', amountFigure: '9000', amountWords: 'Nine Thousand Rupees', chequeNo: 'D-62170631', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-11', serialNo: '11', formDate: '08-Sep-26', amountFigure: '9000', amountWords: 'Nine Thousand Rupees', chequeNo: 'D-62170631', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-12', serialNo: '12', formDate: '08-Sep-26', amountFigure: '6000', amountWords: 'Six Thousand Rupees', chequeNo: 'D-62170632', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
    { id: 'rec-13', serialNo: '13', formDate: '08-Sep-26', amountFigure: '6000', amountWords: 'Six Thousand Rupees', chequeNo: 'D-62170632', chequeDate: '08-Sep-26', branch: '0337 - Thanda Pani Branch', selected: true },
  ];
}
