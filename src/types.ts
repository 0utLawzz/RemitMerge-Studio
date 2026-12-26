export type WorkspaceTab = 'welcome' | 'data' | 'merge' | 'slips' | 'records' | 'postal';

export type FontFamilyOption =
  | 'helvetica'
  | 'times'
  | 'courier'
  | 'square'
  | 'chakra'
  | 'oswald'
  | 'montserrat'
  | 'cinzel'
  | 'space'
  | 'custom';

export interface CustomFontAsset {
  id: string;
  name: string;
  familyName: string;
  fileName: string;
  format: 'ttf' | 'otf' | 'woff' | 'woff2';
  dataUrl: string;
}

export type TransactionMode = 'PO' | 'RTGS' | 'FTT' | 'FDD' | 'Other';
export type CurrencyCode = 'PKR' | 'USD' | 'GBP' | 'EUR' | 'AED' | 'CAD' | 'JPY' | 'AUD' | 'Other';
export type RemittancePurpose = 'Education' | 'FamilySupport' | 'Medical' | 'Other';

export interface RemittanceRecord {
  id: string;
  serialNo: string;
  formDate: string;
  amountFigure: string;
  amountWords: string;
  chequeNo: string;
  chequeDate: string;
  branch: string;
  selected: boolean;
  // Optional per-record overrides (if blank, falls back to BatchDefaults)
  beneficiaryName?: string;
  beneficiaryContact?: string;
  beneficiaryAddress?: string;
  beneficiaryCity?: string;
  beneficiaryCountry?: string;
  beneficiaryId?: string;
  companyNtn?: string;
  accountTitle?: string;
  accountNumber?: string;
  modeOfTransaction?: TransactionMode;
  currency?: CurrencyCode;
  purpose?: RemittancePurpose;
  purposeOther?: string;
  remarks?: string;
  rawColumns?: Record<string, string>;
}

export interface BatchDefaults {
  modeOfTransaction: TransactionMode;
  modeOtherText: string;
  currency: CurrencyCode;
  currencyOtherText: string;
  purpose: RemittancePurpose;
  purposeOtherText: string;
  beneficiaryName: string;
  beneficiaryContact: string;
  beneficiaryAddress: string;
  beneficiaryCity: string;
  beneficiaryCountry: string;
  beneficiaryId: string;
  companyNtn: string;
  accountTitle: string;
  accountCurrency: string;
  accountNumber14: string;
  authorizedPersonName: string;
  authorizedPersonCnic: string;
  senderOfficeName: string;
  senderAddress: string;
  senderPhone: string;
  dispatchAttention: string;
  dispatchRemarks: string;
}

export type FieldGroup = 'header' | 'remittance' | 'beneficiary' | 'applicant' | 'checkbox';

export interface FieldPlacement {
  id: string;
  label: string;
  group: FieldGroup;
  xMm: number;
  yMm: number;
  fontSizePt: number;
  maxWidthMm?: number;
  boxPitchMm?: number;
  boxGapAfterIndex?: number;
  boxGapMm?: number;
  visible: boolean;
  isCheckmark?: boolean;
}

export interface PrintOptions {
  includeBackground: boolean;
  includeBackPage: boolean;
  globalOffsetXMm: number;
  globalOffsetYMm: number;
  textColor: '#0F172A' | '#1E3A8A' | '#000000';
  boldText: boolean;
  formatAmountsWithCommas: boolean;
  uppercaseText: boolean;
  dateFormatDDMMMYYYY: boolean;
  fontFamily: FontFamilyOption;
  fontScale: number;
  customFontId: string | null;
}

export type BrandexLogoKey =
  | 'brandex-purple-orange'
  | 'modern-horizontal'
  | 'column-monogram'
  | 'round-badge'
  | 'ornate-seal';

export type LabelStyle = 'postal-tag' | 'bank-slip';

export interface PostalRecipient {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  selected: boolean;
}

export type PostalBottomStripMode = 'text' | 'images' | 'both';

export interface PostalBottomImage {
  id: string;
  name: string;
  dataUrl: string;
}

export type AccountTagStyle = 'label' | 'ribbon';
export type ClientRibbonColor = 'purple' | 'orange' | 'red' | 'gold';

export interface SavedAccountTag {
  id: string;
  label: string;
  accountNumber: string;
  accountTitle?: string;
}

export interface PostalTagHistoryEntry {
  id: string;
  createdAt: string;
  action: 'Exported' | 'Printed' | 'Saved';
  clientLabel: string;
  recipientCount: number;
  recipientSummary: string;
  recipients: PostalRecipient[];
  labelOptionsSnapshot: {
    brandexLogo: BrandexLogoKey;
    customLogoDataUrl: string | null;
    customLogoName: string | null;
    showClientRibbon: boolean;
    clientRibbonText: string;
    clientRibbonColor: ClientRibbonColor;
    showLogoInFromField: boolean;
    showAccountTag: boolean;
    accountTagStyle: AccountTagStyle;
    accountTagLabel: string;
    accountTagNumber: string;
    accountTagTitle: string;
    showPostalBottomStrip: boolean;
    postalBottomMode: PostalBottomStripMode;
    postalBottomText: string;
    postalBottomImages: PostalBottomImage[];
  };
}

export interface LabelOptions {
  labelStyle: LabelStyle;
  postalSource: 'records' | 'custom';
  brandexLogo: BrandexLogoKey;
  customLogoDataUrl: string | null;
  customLogoName: string | null;
  showLogoInFromField: boolean;
  layoutMode: 'two-up-a4' | 'single-half-a4';
  groupingMode: 'per-record' | 'by-cheque';
  showCutLine: boolean;
  showAmountWords: boolean;
  showEnclosureChecklist: boolean;
  showDateAndSerial: boolean;
  showPostalRefBadge: boolean;
  labelHeaderTitle: string;
  customFooterNote: string;
  enclosures: string[];
  fontFamily: FontFamilyOption;
  customFontId: string | null;
  postalFontScale: number;
  postalNameSizePt: number;
  postalAddressSizePt: number;
  postalCitySizePt: number;
  postalSenderSizePt: number;
  postalPhoneSizePt: number;
  showPostalBottomStrip: boolean;
  postalBottomMode: PostalBottomStripMode;
  postalBottomText: string;
  postalBottomImages: PostalBottomImage[];
  showAccountTag: boolean;
  accountTagStyle: AccountTagStyle;
  accountTagLabel: string;
  accountTagNumber: string;
  accountTagTitle: string;
  showClientRibbon: boolean;
  clientRibbonText: string;
  clientRibbonColor: ClientRibbonColor;
}

export interface CustomBackgroundConfig {
  frontImageUrl: string | null;
  frontPdfBytes: Uint8Array | null;
  frontFileName: string;
  backImageUrl: string | null;
  backPdfBytes: Uint8Array | null;
  backFileName: string;
}

export interface SavedArchiveBatch {
  id: string;
  name: string;
  createdAt: string;
  branchSummary: string;
  recordCount: number;
  totalAmount: number;
  status: 'Prepared' | 'Printed' | 'Dispatched';
  records: RemittanceRecord[];
  defaults: BatchDefaults;
  notes?: string;
}

export interface ColumnMapping {
  serialNo: number;
  formDate: number;
  amountFigure: number;
  amountWords: number;
  chequeNo: number;
  chequeDate: number;
  branch: number;
  beneficiaryName: number;
}
