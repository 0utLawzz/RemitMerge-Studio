import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import {
  CURRENCY_CHECKBOX_POSITIONS,
  DEFAULT_BACK_PDF,
  DEFAULT_FRONT_PDF,
  MODE_CHECKBOX_POSITIONS,
  PURPOSE_CHECKBOX_POSITIONS,
  resolveRecordFieldValue,
} from '../data/defaultData';
import {
  BatchDefaults,
  CustomBackgroundConfig,
  FieldPlacement,
  LabelOptions,
  PrintOptions,
  RemittanceRecord,
} from '../types';
import { DispatchLabelItem } from './labelGrouping';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const HALF_A4_HEIGHT_MM = 148.5;

const MM_TO_PT = 72 / 25.4;

function mmXToPt(xMm: number, pageWidthPt: number): number {
  return (xMm / A4_WIDTH_MM) * pageWidthPt;
}

function mmYFromTopToPt(yMm: number, pageHeightPt: number): number {
  return pageHeightPt - (yMm / A4_HEIGHT_MM) * pageHeightPt;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(Number.isNaN(r) ? 0 : r, Number.isNaN(g) ? 0 : g, Number.isNaN(b) ? 0 : b);
}

/**
 * Standard Helvetica/Courier fonts only encode WinAnsi characters.
 * Replace unsupported glyphs safely so PDF generation never fails on user input.
 */
function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function drawVectorCheckmark(
  page: PDFPage,
  xMm: number,
  yMm: number,
  pageWidthPt: number,
  pageHeightPt: number,
  color: ReturnType<typeof rgb>
) {
  const cx = mmXToPt(xMm, pageWidthPt);
  const cy = mmYFromTopToPt(yMm, pageHeightPt);
  // Crisp check stroke anchored near checkbox center
  page.drawLine({
    start: { x: cx - 2.2, y: cy + 1.2 },
    end: { x: cx - 0.3, y: cy - 1.2 },
    thickness: 1.5,
    color,
  });
  page.drawLine({
    start: { x: cx - 0.3, y: cy - 1.2 },
    end: { x: cx + 3.6, y: cy + 3.4 },
    thickness: 1.5,
    color,
  });
}

function drawFittedText(
  page: PDFPage,
  text: string,
  xPt: number,
  yPt: number,
  fontSize: number,
  maxWidthPt: number | undefined,
  font: PDFFont,
  color: ReturnType<typeof rgb>
) {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return;
  let size = fontSize;
  if (maxWidthPt && maxWidthPt > 10) {
    let width = font.widthOfTextAtSize(clean, size);
    while (width > maxWidthPt && size > 6.5) {
      size -= 0.4;
      width = font.widthOfTextAtSize(clean, size);
    }
  }
  page.drawText(clean, { x: xPt, y: yPt, size, font, color });
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Unable to load template resource: ${url}`);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export async function exportMergedFormsPdf(params: {
  records: RemittanceRecord[];
  defaults: BatchDefaults;
  placements: FieldPlacement[];
  printOptions: PrintOptions;
  customBg: CustomBackgroundConfig;
}): Promise<Uint8Array> {
  const { records, defaults, placements, printOptions, customBg } = params;
  const activeRecords = records.filter((r) => r.selected);
  if (activeRecords.length === 0) {
    throw new Error('Select at least one record before exporting.');
  }

  const outPdf = await PDFDocument.create();
  const fontRegular = await outPdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await outPdf.embedFont(StandardFonts.HelveticaBold);
  const activeFont = printOptions.boldText ? fontBold : fontRegular;
  const textColor = hexToRgb(printOptions.textColor);

  let frontTemplateDoc: PDFDocument | null = null;
  let backTemplateDoc: PDFDocument | null = null;
  let frontEmbeddedImage: Awaited<ReturnType<PDFDocument['embedJpg']>> | null = null;
  let backEmbeddedImage: Awaited<ReturnType<PDFDocument['embedJpg']>> | null = null;

  if (printOptions.includeBackground) {
    if (customBg.frontPdfBytes) {
      frontTemplateDoc = await PDFDocument.load(customBg.frontPdfBytes);
    } else if (customBg.frontImageUrl) {
      const imgBytes = await fetchBytes(customBg.frontImageUrl);
      frontEmbeddedImage = customBg.frontImageUrl.startsWith('data:image/png')
        ? await outPdf.embedPng(imgBytes)
        : await outPdf.embedJpg(imgBytes);
    } else {
      const frontPdfBytes = await fetchBytes(DEFAULT_FRONT_PDF);
      frontTemplateDoc = await PDFDocument.load(frontPdfBytes);
    }
  }

  if (printOptions.includeBackPage) {
    if (customBg.backPdfBytes) {
      backTemplateDoc = await PDFDocument.load(customBg.backPdfBytes);
    } else if (customBg.backImageUrl) {
      const imgBytes = await fetchBytes(customBg.backImageUrl);
      backEmbeddedImage = customBg.backImageUrl.startsWith('data:image/png')
        ? await outPdf.embedPng(imgBytes)
        : await outPdf.embedJpg(imgBytes);
    } else {
      const backPdfBytes = await fetchBytes(DEFAULT_BACK_PDF);
      backTemplateDoc = await PDFDocument.load(backPdfBytes);
    }
  }

  const defaultA4WidthPt = A4_WIDTH_MM * MM_TO_PT;
  const defaultA4HeightPt = A4_HEIGHT_MM * MM_TO_PT;

  for (const record of activeRecords) {
    let page: PDFPage;

    if (printOptions.includeBackground && frontTemplateDoc) {
      const [copiedFront] = await outPdf.copyPages(frontTemplateDoc, [0]);
      page = outPdf.addPage(copiedFront);
    } else if (printOptions.includeBackground && frontEmbeddedImage) {
      page = outPdf.addPage([defaultA4WidthPt, defaultA4HeightPt]);
      page.drawImage(frontEmbeddedImage, {
        x: 0,
        y: 0,
        width: defaultA4WidthPt,
        height: defaultA4HeightPt,
      });
    } else {
      page = outPdf.addPage([defaultA4WidthPt, defaultA4HeightPt]);
    }

    const { width: pageW, height: pageH } = page.getSize();
    const ox = printOptions.globalOffsetXMm;
    const oy = printOptions.globalOffsetYMm;

    for (const field of placements) {
      if (!field.visible) continue;

      if (field.id === 'modeCheck') {
        const mode = record.modeOfTransaction ?? defaults.modeOfTransaction;
        const pos = MODE_CHECKBOX_POSITIONS[mode];
        if (pos) {
          drawVectorCheckmark(page, pos.xMm + ox, pos.yMm + oy, pageW, pageH, textColor);
        }
        continue;
      }

      if (field.id === 'currencyCheck') {
        const curr = record.currency ?? defaults.currency;
        const pos = CURRENCY_CHECKBOX_POSITIONS[curr];
        if (pos) {
          drawVectorCheckmark(page, pos.xMm + ox, pos.yMm + oy, pageW, pageH, textColor);
        }
        continue;
      }

      if (field.id === 'purposeCheck') {
        const purpose = record.purpose ?? defaults.purpose;
        const pos = PURPOSE_CHECKBOX_POSITIONS[purpose];
        if (pos) {
          drawVectorCheckmark(page, pos.xMm + ox, pos.yMm + oy, pageW, pageH, textColor);
        }
        continue;
      }

      const value = resolveRecordFieldValue(record, defaults, field.id, printOptions);
      if (!value) continue;

      if (field.id === 'accountNumber14') {
        const pitch = field.boxPitchMm ?? 4.02;
        const gapAfter = field.boxGapAfterIndex ?? 4;
        const gapMm = field.boxGapMm ?? 1.75;
        for (let i = 0; i < value.length && i < 14; i++) {
          const extraGap = i >= gapAfter ? gapMm : 0;
          const digitXMm = field.xMm + ox + i * pitch + extraGap;
          const digitYMm = field.yMm + oy;
          page.drawText(value[i], {
            x: mmXToPt(digitXMm, pageW),
            y: mmYFromTopToPt(digitYMm, pageH),
            size: field.fontSizePt,
            font: activeFont,
            color: textColor,
          });
        }
        continue;
      }

      const xPt = mmXToPt(field.xMm + ox, pageW);
      const yPt = mmYFromTopToPt(field.yMm + oy, pageH);
      const maxWidthPt = field.maxWidthMm ? (field.maxWidthMm / A4_WIDTH_MM) * pageW : undefined;
      drawFittedText(page, value, xPt, yPt, field.fontSizePt, maxWidthPt, activeFont, textColor);
    }

    if (printOptions.includeBackPage) {
      if (backTemplateDoc) {
        const [copiedBack] = await outPdf.copyPages(backTemplateDoc, [0]);
        outPdf.addPage(copiedBack);
      } else if (backEmbeddedImage) {
        const backPage = outPdf.addPage([defaultA4WidthPt, defaultA4HeightPt]);
        backPage.drawImage(backEmbeddedImage, {
          x: 0,
          y: 0,
          width: defaultA4WidthPt,
          height: defaultA4HeightPt,
        });
      }
    }
  }

  return await outPdf.save();
}

function drawHalfA4LabelSlot(
  page: PDFPage,
  item: DispatchLabelItem,
  slotTopMm: number,
  options: LabelOptions,
  fonts: { regular: PDFFont; bold: PDFFont; mono: PDFFont },
  pageWidthPt: number,
  pageHeightPt: number
) {
  const yFromTop = (localMm: number) => pageHeightPt - (slotTopMm + localMm) * MM_TO_PT;
  const xFromLeft = (mm: number) => mm * MM_TO_PT;

  const plum = rgb(0.482, 0.122, 0.306); // #7B1F4E
  const ink = rgb(0.059, 0.09, 0.165); // #0F172A
  const muted = rgb(0.39, 0.45, 0.54); // #64748B
  const border = rgb(0.79, 0.83, 0.88);
  const surface = rgb(0.97, 0.98, 0.99);

  const marginX = 11;
  const marginY = 9;
  const boxW = A4_WIDTH_MM - marginX * 2; // 188mm
  const boxH = HALF_A4_HEIGHT_MM - marginY * 2; // 130.5mm

  // Outer Label Frame
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + boxH),
    width: boxW * MM_TO_PT,
    height: boxH * MM_TO_PT,
    borderColor: ink,
    borderWidth: 1.1,
  });

  // Top Header Strip (12mm tall)
  const headerH = 12;
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + headerH),
    width: boxW * MM_TO_PT,
    height: headerH * MM_TO_PT,
    color: plum,
  });

  page.drawText(sanitizeWinAnsi(options.labelHeaderTitle), {
    x: xFromLeft(marginX + 4),
    y: yFromTop(marginY + 7.6),
    size: 9.5,
    font: fonts.bold,
    color: rgb(1, 1, 1),
  });

  const tagText = sanitizeWinAnsi(item.titleTag);
  const tagW = fonts.mono.widthOfTextAtSize(tagText, 9.5);
  page.drawText(tagText, {
    x: xFromLeft(marginX + boxW - 4) - tagW,
    y: yFromTop(marginY + 7.6),
    size: 9.5,
    font: fonts.mono,
    color: rgb(1, 1, 1),
  });

  // TO (Branch) & FROM (Sender) 2-column band
  const colSplitX = marginX + 112;
  const addrTop = marginY + headerH;
  const addrH = 38;

  page.drawLine({
    start: { x: xFromLeft(colSplitX), y: yFromTop(addrTop) },
    end: { x: xFromLeft(colSplitX), y: yFromTop(addrTop + addrH) },
    thickness: 0.75,
    color: border,
  });
  page.drawLine({
    start: { x: xFromLeft(marginX), y: yFromTop(addrTop + addrH) },
    end: { x: xFromLeft(marginX + boxW), y: yFromTop(addrTop + addrH) },
    thickness: 0.75,
    color: border,
  });

  // Left: TO / BRANCH
  page.drawText('DISPATCH TO (DESTINATION BRANCH)', {
    x: xFromLeft(marginX + 4),
    y: yFromTop(addrTop + 5.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });

  drawFittedText(
    page,
    'Meezan Bank Limited',
    xFromLeft(marginX + 4),
    yFromTop(addrTop + 12.2),
    10.5,
    104 * MM_TO_PT,
    fonts.bold,
    ink
  );
  drawFittedText(
    page,
    item.branch,
    xFromLeft(marginX + 4),
    yFromTop(addrTop + 19.2),
    12.5,
    104 * MM_TO_PT,
    fonts.bold,
    plum
  );
  drawFittedText(
    page,
    `Attn: ${item.attention || 'Branch Operations / Remittance Desk'}`,
    xFromLeft(marginX + 4),
    yFromTop(addrTop + 26.5),
    8.5,
    104 * MM_TO_PT,
    fonts.regular,
    ink
  );
  if (options.showDateAndSerial) {
    drawFittedText(
      page,
      `Dispatch Date: ${item.date || '-'}   |   Mode: ${item.modeOfTransaction}`,
      xFromLeft(marginX + 4),
      yFromTop(addrTop + 33.0),
      8.2,
      104 * MM_TO_PT,
      fonts.mono,
      muted
    );
  }

  // Right: FROM / APPLICANT
  page.drawText('FROM (APPLICANT / SENDER)', {
    x: xFromLeft(colSplitX + 4),
    y: yFromTop(addrTop + 5.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  drawFittedText(
    page,
    item.senderName || 'Official Remittance Desk',
    xFromLeft(colSplitX + 4),
    yFromTop(addrTop + 12.5),
    9.5,
    70 * MM_TO_PT,
    fonts.bold,
    ink
  );
  drawFittedText(
    page,
    item.senderAddress || '',
    xFromLeft(colSplitX + 4),
    yFromTop(addrTop + 19.0),
    8.2,
    70 * MM_TO_PT,
    fonts.regular,
    ink
  );
  if (item.senderPhone) {
    drawFittedText(
      page,
      `Tel: ${item.senderPhone}`,
      xFromLeft(colSplitX + 4),
      yFromTop(addrTop + 25.5),
      8.2,
      70 * MM_TO_PT,
      fonts.mono,
      muted
    );
  }

  // Instrument & Amount Band
  const instTop = addrTop + addrH;
  const instH = 38;
  page.drawRectangle({
    x: xFromLeft(marginX + 0.4),
    y: yFromTop(instTop + instH),
    width: (boxW - 0.8) * MM_TO_PT,
    height: instH * MM_TO_PT,
    color: surface,
  });
  page.drawLine({
    start: { x: xFromLeft(marginX), y: yFromTop(instTop + instH) },
    end: { x: xFromLeft(marginX + boxW), y: yFromTop(instTop + instH) },
    thickness: 0.75,
    color: border,
  });

  page.drawText('CHEQUE / INSTRUMENT NO.', {
    x: xFromLeft(marginX + 4),
    y: yFromTop(instTop + 6.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  drawFittedText(
    page,
    item.chequeNos.join(', ') || '-',
    xFromLeft(marginX + 4),
    yFromTop(instTop + 14.0),
    12,
    78 * MM_TO_PT,
    fonts.mono,
    ink
  );

  page.drawText('SERIAL REF (S#)', {
    x: xFromLeft(marginX + 86),
    y: yFromTop(instTop + 6.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  drawFittedText(
    page,
    item.serialRefs.join(', ') || '-',
    xFromLeft(marginX + 86),
    yFromTop(instTop + 14.0),
    11,
    42 * MM_TO_PT,
    fonts.mono,
    ink
  );

  page.drawText('AMOUNT', {
    x: xFromLeft(marginX + 132),
    y: yFromTop(instTop + 6.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  drawFittedText(
    page,
    item.totalAmountFormatted,
    xFromLeft(marginX + 132),
    yFromTop(instTop + 14.0),
    12,
    52 * MM_TO_PT,
    fonts.mono,
    plum
  );

  if (options.showAmountWords && item.amountWordsSummary) {
    page.drawText('AMOUNT IN WORDS:', {
      x: xFromLeft(marginX + 4),
      y: yFromTop(instTop + 24.0),
      size: 7.2,
      font: fonts.bold,
      color: muted,
    });
    drawFittedText(
      page,
      item.amountWordsSummary,
      xFromLeft(marginX + 36),
      yFromTop(instTop + 24.0),
      9,
      146 * MM_TO_PT,
      fonts.bold,
      ink
    );
  }

  drawFittedText(
    page,
    `Remarks: ${item.remarks || '-'}`,
    xFromLeft(marginX + 4),
    yFromTop(instTop + 32.5),
    8,
    178 * MM_TO_PT,
    fonts.regular,
    muted
  );

  // Bottom Band: Enclosures + Receiver Stamp/Sign
  const botTop = instTop + instH;
  const botH = boxH - headerH - addrH - instH; // ~42.5mm

  if (options.showEnclosureChecklist) {
    page.drawText('ENCLOSURES CHECKLIST', {
      x: xFromLeft(marginX + 4),
      y: yFromTop(botTop + 6.5),
      size: 7.2,
      font: fonts.bold,
      color: muted,
    });
    options.enclosures.slice(0, 3).forEach((enc, i) => {
      const yPos = botTop + 13.5 + i * 7.2;
      page.drawRectangle({
        x: xFromLeft(marginX + 4),
        y: yFromTop(yPos + 0.6),
        width: 3.2 * MM_TO_PT,
        height: 3.2 * MM_TO_PT,
        borderColor: ink,
        borderWidth: 0.7,
      });
      drawFittedText(
        page,
        enc,
        xFromLeft(marginX + 9.5),
        yFromTop(yPos),
        8.2,
        102 * MM_TO_PT,
        fonts.regular,
        ink
      );
    });
  }

  // Receiver Acknowledgement box on bottom right
  const recX = marginX + 118;
  page.drawLine({
    start: { x: xFromLeft(recX), y: yFromTop(botTop) },
    end: { x: xFromLeft(recX), y: yFromTop(marginY + boxH) },
    thickness: 0.75,
    color: border,
  });
  page.drawText('RECEIVED BY / BANK STAMP', {
    x: xFromLeft(recX + 4),
    y: yFromTop(botTop + 6.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  page.drawLine({
    start: { x: xFromLeft(recX + 4), y: yFromTop(marginY + boxH - 8) },
    end: { x: xFromLeft(marginX + boxW - 5), y: yFromTop(marginY + boxH - 8) },
    thickness: 0.6,
    color: border,
  });
  drawFittedText(
    page,
    options.customFooterNote || 'Signature & Date',
    xFromLeft(recX + 4),
    yFromTop(marginY + boxH - 3.5),
    7,
    64 * MM_TO_PT,
    fonts.regular,
    muted
  );

  // Suppress unused warning on pageWidthPt
  void pageWidthPt;
}

export async function exportDispatchLabelsPdf(params: {
  items: DispatchLabelItem[];
  options: LabelOptions;
}): Promise<Uint8Array> {
  const { items, options } = params;
  if (items.length === 0) {
    throw new Error('Select at least one record to generate dispatch labels.');
  }

  const outPdf = await PDFDocument.create();
  const regular = await outPdf.embedFont(StandardFonts.Helvetica);
  const bold = await outPdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await outPdf.embedFont(StandardFonts.CourierBold);
  const fonts = { regular, bold, mono };

  const a4W = A4_WIDTH_MM * MM_TO_PT;
  const a4H = A4_HEIGHT_MM * MM_TO_PT;
  const halfH = HALF_A4_HEIGHT_MM * MM_TO_PT;

  if (options.layoutMode === 'single-half-a4') {
    for (const item of items) {
      const page = outPdf.addPage([a4W, halfH]);
      drawHalfA4LabelSlot(page, item, 0, options, fonts, a4W, halfH);
    }
  } else {
    // two-up-a4: 2 half-A4 labels per full A4 portrait page
    for (let i = 0; i < items.length; i += 2) {
      const page = outPdf.addPage([a4W, a4H]);
      drawHalfA4LabelSlot(page, items[i], 0, options, fonts, a4W, a4H);

      if (options.showCutLine) {
        const cutY = a4H - HALF_A4_HEIGHT_MM * MM_TO_PT;
        page.drawLine({
          start: { x: 8 * MM_TO_PT, y: cutY },
          end: { x: (A4_WIDTH_MM - 8) * MM_TO_PT, y: cutY },
          thickness: 0.7,
          dashArray: [4, 4],
          color: rgb(0.58, 0.64, 0.72),
        });
      }

      if (i + 1 < items.length) {
        drawHalfA4LabelSlot(page, items[i + 1], HALF_A4_HEIGHT_MM, options, fonts, a4W, a4H);
      }
    }
  }

  return await outPdf.save();
}

export function downloadBytesAsFile(bytes: Uint8Array, filename: string, mimeType = 'application/pdf') {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
