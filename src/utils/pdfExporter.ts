import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb } from 'pdf-lib';
import {
  BRANDEX_LOGOS,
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
  CustomFontAsset,
  FieldPlacement,
  LabelOptions,
  PrintOptions,
  RemittanceRecord,
} from '../types';
import { dataUrlToUint8Array, embedSelectedPdfFonts } from './fontManager';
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

function wrapTextLines(
  text: string,
  maxWidthPt: number,
  font: PDFFont,
  fontSize: number
): string[] {
  const clean = sanitizeWinAnsi(text).trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidthPt) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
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

async function embedImageDataUrl(outPdf: PDFDocument, dataUrl: string): Promise<PDFImage | null> {
  try {
    if (dataUrl.startsWith('data:image/png')) {
      return await outPdf.embedPng(dataUrlToUint8Array(dataUrl));
    }
    if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
      return await outPdf.embedJpg(dataUrlToUint8Array(dataUrl));
    }
    // Convert WebP / GIF / other browser-readable formats to PNG via canvas
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 160;
    canvas.height = img.naturalHeight || 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngDataUrl = canvas.toDataURL('image/png');
    return await outPdf.embedPng(dataUrlToUint8Array(pngDataUrl));
  } catch {
    return null;
  }
}

export async function exportMergedFormsPdf(params: {
  records: RemittanceRecord[];
  defaults: BatchDefaults;
  placements: FieldPlacement[];
  printOptions: PrintOptions;
  customBg: CustomBackgroundConfig;
  customFont?: CustomFontAsset | null;
}): Promise<Uint8Array> {
  const { records, defaults, placements, printOptions, customBg, customFont = null } = params;
  const activeRecords = records.filter((r) => r.selected);
  if (activeRecords.length === 0) {
    throw new Error('Select at least one record before exporting.');
  }

  const outPdf = await PDFDocument.create();
  const fonts = await embedSelectedPdfFonts(
    outPdf,
    printOptions.fontFamily ?? 'helvetica',
    customFont
  );
  const activeFont = printOptions.boldText ? fonts.bold : fonts.regular;
  const fontScale = printOptions.fontScale ?? 1;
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
            size: Number((field.fontSizePt * fontScale).toFixed(2)),
            font: activeFont,
            color: textColor,
          });
        }
        continue;
      }

      const xPt = mmXToPt(field.xMm + ox, pageW);
      const yPt = mmYFromTopToPt(field.yMm + oy, pageH);
      const maxWidthPt = field.maxWidthMm ? (field.maxWidthMm / A4_WIDTH_MM) * pageW : undefined;
      drawFittedText(
        page,
        value,
        xPt,
        yPt,
        Number((field.fontSizePt * fontScale).toFixed(2)),
        maxWidthPt,
        activeFont,
        textColor
      );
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

function drawPhoneIconVector(
  page: PDFPage,
  cxPt: number,
  cyPt: number,
  radiusPt: number,
  color: ReturnType<typeof rgb>
) {
  page.drawCircle({
    x: cxPt,
    y: cyPt,
    size: radiusPt,
    borderColor: color,
    borderWidth: 1.8,
  });
  // Crisp geometric handset inside circle
  page.drawLine({
    start: { x: cxPt - radiusPt * 0.42, y: cyPt - radiusPt * 0.28 },
    end: { x: cxPt + radiusPt * 0.28, y: cyPt + radiusPt * 0.42 },
    thickness: 2.2,
    color,
  });
  page.drawCircle({ x: cxPt - radiusPt * 0.32, y: cyPt - radiusPt * 0.38, size: 2.4, color });
  page.drawCircle({ x: cxPt + radiusPt * 0.36, y: cyPt + radiusPt * 0.32, size: 2.4, color });
}

function drawPostalTagHalfA4Slot(
  page: PDFPage,
  item: DispatchLabelItem,
  slotTopMm: number,
  options: LabelOptions,
  fonts: { regular: PDFFont; bold: PDFFont; mono: PDFFont },
  logoImage: PDFImage | null,
  bottomImages: PDFImage[],
  pageHeightPt: number
) {
  const yFromTop = (localMm: number) => pageHeightPt - (slotTopMm + localMm) * MM_TO_PT;
  const xFromLeft = (mm: number) => mm * MM_TO_PT;

  const burgundy = rgb(0.416, 0.118, 0.847); // Brandex Purple #6A1ED8
  const navy = rgb(0.153, 0.039, 0.329); // Deep Purple Ink #270A54
  const vividRed = rgb(0.984, 0.349, 0.008); // Brandex Orange #FB5902
  const blush = rgb(0.957, 0.933, 0.992); // Soft Lavender #F4EEFD
  const stripBg = rgb(1, 0.973, 0.957); // Soft Warm Tint #FFF8F4
  const black = rgb(0.153, 0.039, 0.329);

  const marginX = 12;
  const marginY = 10;
  const boxW = A4_WIDTH_MM - marginX * 2; // 186mm
  const boxH = HALF_A4_HEIGHT_MM - marginY * 2; // 128.5mm
  const splitX = marginX + 108; // 58% left TO, 42% right FROM

  const gold = rgb(0.984, 0.349, 0.008); // Accent Orange #FB5902
  const crimson = rgb(0.416, 0.118, 0.847); // Primary Purple #6A1ED8
  const goldLight = rgb(1, 0.745, 0.6); // Soft Orange Highlight #FFBE99
  const labelBg = rgb(1, 0.953, 0.925); // Soft Orange Tint #FFF3EC

  const accountLabel = sanitizeWinAnsi((options.accountTagLabel ?? 'A/C NO.').trim() || 'A/C NO.');
  const accountNumber = sanitizeWinAnsi((options.accountTagNumber ?? '').trim());
  const accountTitle = sanitizeWinAnsi((options.accountTagTitle ?? '').trim());
  const accountStyle = options.accountTagStyle ?? 'ribbon';
  const hasAccount = Boolean(options.showAccountTag) && Boolean(accountNumber);
  const showAccountLabel = hasAccount && accountStyle === 'label';
  const showAccountRibbon = hasAccount && accountStyle === 'ribbon';
  const showLogoInFrom = (options.showLogoInFromField ?? true) && Boolean(logoImage);

  const showBottom = Boolean(options.showPostalBottomStrip);
  const row1H = 10.5;
  const row2H = 26;
  const row4H = 17;
  const ribbonH = showAccountRibbon ? 8.5 : 0;
  const row5H = showBottom ? 22 : 0;
  const row3H = boxH - row1H - row2H - row4H - ribbonH - row5H;

  // Soft lavender header row fill
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + row1H),
    width: boxW * MM_TO_PT,
    height: row1H * MM_TO_PT,
    color: blush,
  });

  // Soft lavender fill on TO Address cell
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + row1H + row2H + row3H),
    width: (splitX - marginX) * MM_TO_PT,
    height: row3H * MM_TO_PT,
    color: blush,
  });

  // Soft tint fill on optional fixed Row 5 Bottom Strip
  if (showBottom) {
    page.drawRectangle({
      x: xFromLeft(marginX),
      y: yFromTop(marginY + boxH),
      width: boxW * MM_TO_PT,
      height: row5H * MM_TO_PT,
      color: stripBg,
    });
  }

  // Full-width crimson background for optional fixed 8.5mm Account Number Ribbon
  if (showAccountRibbon) {
    const ribbonTopMm = marginY + row1H + row2H + row3H + row4H;
    page.drawRectangle({
      x: xFromLeft(marginX),
      y: yFromTop(ribbonTopMm + ribbonH),
      width: boxW * MM_TO_PT,
      height: ribbonH * MM_TO_PT,
      color: crimson,
    });
    page.drawLine({
      start: { x: xFromLeft(marginX), y: yFromTop(ribbonTopMm) },
      end: { x: xFromLeft(marginX + boxW), y: yFromTop(ribbonTopMm) },
      thickness: 1.2,
      color: gold,
    });
    if (showBottom) {
      page.drawLine({
        start: { x: xFromLeft(marginX), y: yFromTop(ribbonTopMm + ribbonH) },
        end: { x: xFromLeft(marginX + boxW), y: yFromTop(ribbonTopMm + ribbonH) },
        thickness: 1.4,
        color: gold,
      });
    }
  }

  // Outer Frame
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + boxH),
    width: boxW * MM_TO_PT,
    height: boxH * MM_TO_PT,
    borderColor: burgundy,
    borderWidth: 2.3,
  });

  // Vertical center split (ends cleanly above Ribbon / Row 5 bottom strip)
  page.drawLine({
    start: { x: xFromLeft(splitX), y: yFromTop(marginY) },
    end: { x: xFromLeft(splitX), y: yFromTop(marginY + row1H + row2H + row3H + row4H) },
    thickness: 1.9,
    color: burgundy,
  });

  // Horizontal row dividers
  const dividerOffsets = [row1H, row1H + row2H, row1H + row2H + row3H];
  if (showAccountRibbon || showBottom) {
    dividerOffsets.push(row1H + row2H + row3H + row4H);
  }
  dividerOffsets.forEach((offsetMm) => {
    page.drawLine({
      start: { x: xFromLeft(marginX), y: yFromTop(marginY + offsetMm) },
      end: { x: xFromLeft(marginX + boxW), y: yFromTop(marginY + offsetMm) },
      thickness: 1.9,
      color: burgundy,
    });
  });

  // Row 1: TO | FROM centered headers
  const toHeaderW = fonts.bold.widthOfTextAtSize('TO', 12);
  page.drawText('TO', {
    x: xFromLeft(marginX) + ((splitX - marginX) * MM_TO_PT - toHeaderW) / 2,
    y: yFromTop(marginY + 7.1),
    size: 12,
    font: fonts.bold,
    color: burgundy,
  });

  const fromHeaderW = fonts.bold.widthOfTextAtSize('FROM', 12);
  page.drawText('FROM', {
    x: xFromLeft(splitX) + ((marginX + boxW - splitX) * MM_TO_PT - fromHeaderW) / 2,
    y: yFromTop(marginY + 7.1),
    size: 12,
    font: fonts.bold,
    color: vividRed,
  });

  // Row 2 Left: Recipient Name (Bold Navy Uppercase)
  const scale = options.postalFontScale ?? 1;
  const baseNamePt = (options.postalNameSizePt ?? 20) * scale;
  const addrPt = (options.postalAddressSizePt ?? 12) * scale;
  const cityPt = (options.postalCitySizePt ?? 18) * scale;
  const senderPt = (options.postalSenderSizePt ?? 10) * scale;
  const leftPhonePt = (options.postalPhoneSizePt ?? 14.5) * scale;
  const rightPhonePt = Math.max(8.5, (options.postalPhoneSizePt ?? 14.5) - 1) * scale;

  const nameText = sanitizeWinAnsi((item.recipientName || 'RECIPIENT NAME').toUpperCase());
  const nameMaxW = (splitX - marginX - 8) * MM_TO_PT;
  let nameSize = baseNamePt;
  while (fonts.bold.widthOfTextAtSize(nameText, nameSize) > nameMaxW && nameSize > 10.5) {
    nameSize -= 0.5;
  }
  const nameLines = wrapTextLines(nameText, nameMaxW, fonts.bold, nameSize).slice(0, 2);
  const nameStepMm = Math.max(5.5, (nameSize * 1.15) / MM_TO_PT);
  nameLines.forEach((ln, idx) => {
    const startY =
      nameLines.length === 1
        ? marginY + row1H + row2H * 0.62
        : marginY + row1H + row2H * 0.43 + idx * nameStepMm;
    page.drawText(ln, {
      x: xFromLeft(marginX + 4),
      y: yFromTop(startY),
      size: nameSize,
      font: fonts.bold,
      color: navy,
    });
  });

  // Row 2 Right: Brandex or Custom Logo Image
  if (logoImage) {
    const cellW = (marginX + boxW - splitX - 6) * MM_TO_PT;
    const cellH = (row2H - 4) * MM_TO_PT;
    const dims = logoImage.scaleToFit(cellW, cellH);
    const imgX = xFromLeft(splitX + 3) + (cellW - dims.width) / 2;
    const imgY = yFromTop(marginY + row1H + row2H - 2) + (cellH - dims.height) / 2;
    page.drawImage(logoImage, {
      x: imgX,
      y: imgY,
      width: dims.width,
      height: dims.height,
    });
  }

  // Row 3 Left: Recipient Address + Bold Red City
  const addrMaxW = (splitX - marginX - 8) * MM_TO_PT;
  const addrStepMm = Math.max(4.0, (addrPt * 1.32) / MM_TO_PT);
  const addrLines = wrapTextLines(item.recipientAddress || '', addrMaxW, fonts.bold, addrPt).slice(0, 6);
  const cityText = sanitizeWinAnsi(item.recipientCity || '');
  const totalBlockMm = addrLines.length * addrStepMm + (cityText ? (cityPt * 1.25) / MM_TO_PT : 0);
  const addrStartMm = marginY + row1H + row2H + Math.max(7, (row3H - totalBlockMm) / 2 + 2.5);

  addrLines.forEach((ln, idx) => {
    page.drawText(ln, {
      x: xFromLeft(marginX + 4),
      y: yFromTop(addrStartMm + idx * addrStepMm),
      size: addrPt,
      font: fonts.bold,
      color: burgundy,
    });
  });

  if (cityText) {
    const cityY = addrStartMm + addrLines.length * addrStepMm + 2.4;
    drawFittedText(
      page,
      cityText,
      xFromLeft(marginX + 4),
      yFromTop(cityY),
      cityPt,
      addrMaxW,
      fonts.bold,
      vividRed
    );
  }

  // Row 3 Right: Optional Logo in FROM Field + Sender Address (Centered Bold Purple Uppercase)
  const cellFromW = marginX + boxW - splitX;
  const fromLogoReservedMm = showLogoInFrom ? 10 : 0;
  if (showLogoInFrom && logoImage) {
    const dims = logoImage.scaleToFit(44 * MM_TO_PT, 7.5 * MM_TO_PT);
    const lx = xFromLeft(splitX) + (cellFromW * MM_TO_PT - dims.width) / 2;
    const ly = yFromTop(marginY + row1H + row2H + 2.5 + 7.5) + (7.5 * MM_TO_PT - dims.height) / 2;
    page.drawImage(logoImage, {
      x: lx,
      y: ly,
      width: dims.width,
      height: dims.height,
    });
  }

  const senderMaxW = (cellFromW - 8) * MM_TO_PT;
  const senderStepMm = Math.max(3.2, (senderPt * 1.28) / MM_TO_PT);
  const senderLines = wrapTextLines(
    (item.senderAddress || '').toUpperCase(),
    senderMaxW,
    fonts.bold,
    senderPt
  ).slice(0, showAccountLabel ? 4 : 6);
  const labelBoxHMm = 11;
  const reservedBottomMm = showAccountLabel ? labelBoxHMm + 4 : 0;
  const availableSenderHMm = Math.max(10, row3H - fromLogoReservedMm - reservedBottomMm);
  const senderStartMm =
    marginY +
    row1H +
    row2H +
    fromLogoReservedMm +
    Math.max(4.5, (availableSenderHMm - senderLines.length * senderStepMm) / 2 + 2);

  senderLines.forEach((ln, idx) => {
    const lw = fonts.bold.widthOfTextAtSize(ln, senderPt);
    page.drawText(ln, {
      x: xFromLeft(splitX) + (cellFromW * MM_TO_PT - lw) / 2,
      y: yFromTop(senderStartMm + idx * senderStepMm),
      size: senderPt,
      font: fonts.bold,
      color: navy,
    });
  });

  // Optional Account Number Label Badge inside FROM column
  if (showAccountLabel) {
    const cellW = marginX + boxW - splitX;
    const badgeW = Math.min(66, cellW - 8);
    const badgeX = splitX + (cellW - badgeW) / 2;
    const badgeBottomMm = marginY + row1H + row2H + row3H - (options.showPostalRefBadge ? 6 : 3);
    const badgeTopMm = badgeBottomMm - labelBoxHMm;

    page.drawRectangle({
      x: xFromLeft(badgeX),
      y: yFromTop(badgeBottomMm),
      width: badgeW * MM_TO_PT,
      height: labelBoxHMm * MM_TO_PT,
      color: labelBg,
      borderColor: gold,
      borderWidth: 0.9,
    });
    // Crimson left accent bar
    page.drawRectangle({
      x: xFromLeft(badgeX),
      y: yFromTop(badgeBottomMm),
      width: 1.5 * MM_TO_PT,
      height: labelBoxHMm * MM_TO_PT,
      color: crimson,
    });

    const innerLeft = xFromLeft(badgeX + 3.2);
    const innerMaxW = (badgeW - 5.2) * MM_TO_PT;
    const topLabel = accountLabel.toUpperCase();
    page.drawText(topLabel, {
      x: innerLeft,
      y: yFromTop(badgeTopMm + 4),
      size: 6.2,
      font: fonts.bold,
      color: crimson,
    });
    if (accountTitle) {
      const titleMaxW = Math.max(18, innerMaxW - fonts.bold.widthOfTextAtSize(topLabel, 6.2) - 4);
      let titleText = accountTitle;
      while (fonts.regular.widthOfTextAtSize(titleText, 6) > titleMaxW && titleText.length > 3) {
        titleText = titleText.slice(0, -1);
      }
      const tw = fonts.regular.widthOfTextAtSize(titleText, 6);
      page.drawText(titleText, {
        x: xFromLeft(badgeX + badgeW - 2) - tw,
        y: yFromTop(badgeTopMm + 4),
        size: 6,
        font: fonts.regular,
        color: rgb(0.35, 0.39, 0.45),
      });
    }
    let accSize = 8.8;
    while (fonts.mono.widthOfTextAtSize(accountNumber, accSize) > innerMaxW && accSize > 6.5) {
      accSize -= 0.3;
    }
    page.drawText(accountNumber, {
      x: innerLeft,
      y: yFromTop(badgeTopMm + 9.2),
      size: accSize,
      font: fonts.mono,
      color: navy,
    });
  }

  if (options.showPostalRefBadge && (item.serialRefs.length > 0 || item.chequeNos.length > 0)) {
    const refStr = sanitizeWinAnsi(
      `${item.serialRefs.length ? `S# ${item.serialRefs.join(', ')}` : ''}${
        item.chequeNos.length ? ` | ${item.chequeNos.join(', ')}` : ''
      }`
    );
    const rw = fonts.mono.widthOfTextAtSize(refStr, 7.5);
    page.drawText(refStr, {
      x: xFromLeft(splitX) + ((marginX + boxW - splitX) * MM_TO_PT - rw) / 2,
      y: yFromTop(marginY + row1H + row2H + row3H - 2.6),
      size: 7.5,
      font: fonts.mono,
      color: rgb(0.39, 0.45, 0.54),
    });
  }

  // Row 4: Phone Numbers with Circular Phone Icons
  const row4Top = marginY + row1H + row2H + row3H;
  const row4CenterY = yFromTop(row4Top + row4H / 2);

  // Left phone icon split
  const leftIconBoxW = 21;
  page.drawLine({
    start: { x: xFromLeft(marginX + leftIconBoxW), y: yFromTop(row4Top) },
    end: { x: xFromLeft(marginX + leftIconBoxW), y: yFromTop(row4Top + row4H) },
    thickness: 1.9,
    color: burgundy,
  });
  drawPhoneIconVector(
    page,
    xFromLeft(marginX + leftIconBoxW / 2),
    row4CenterY,
    5.2 * MM_TO_PT,
    black
  );
  const leftPhoneText = sanitizeWinAnsi(item.recipientPhone || '-');
  const leftPhoneMaxW = (splitX - (marginX + leftIconBoxW) - 4) * MM_TO_PT;
  let fittedLeftPhone = leftPhonePt;
  while (fonts.bold.widthOfTextAtSize(leftPhoneText, fittedLeftPhone) > leftPhoneMaxW && fittedLeftPhone > 9) {
    fittedLeftPhone -= 0.5;
  }
  const leftPhoneW = fonts.bold.widthOfTextAtSize(leftPhoneText, fittedLeftPhone);
  page.drawText(leftPhoneText, {
    x:
      xFromLeft(marginX + leftIconBoxW) +
      ((splitX - (marginX + leftIconBoxW)) * MM_TO_PT - leftPhoneW) / 2,
    y: yFromTop(row4Top + row4H * 0.62),
    size: fittedLeftPhone,
    font: fonts.bold,
    color: burgundy,
  });

  // Right phone icon split
  const rightIconBoxW = 20;
  page.drawLine({
    start: { x: xFromLeft(splitX + rightIconBoxW), y: yFromTop(row4Top) },
    end: { x: xFromLeft(splitX + rightIconBoxW), y: yFromTop(row4Top + row4H) },
    thickness: 1.9,
    color: burgundy,
  });
  drawPhoneIconVector(
    page,
    xFromLeft(splitX + rightIconBoxW / 2),
    row4CenterY,
    5.2 * MM_TO_PT,
    black
  );
  const rightPhoneText = sanitizeWinAnsi(item.senderPhone || '-');
  const rightPhoneMaxW = (marginX + boxW - (splitX + rightIconBoxW) - 4) * MM_TO_PT;
  let fittedRightPhone = rightPhonePt;
  while (fonts.bold.widthOfTextAtSize(rightPhoneText, fittedRightPhone) > rightPhoneMaxW && fittedRightPhone > 8.5) {
    fittedRightPhone -= 0.5;
  }
  const rightPhoneW = fonts.bold.widthOfTextAtSize(rightPhoneText, fittedRightPhone);
  page.drawText(rightPhoneText, {
    x:
      xFromLeft(splitX + rightIconBoxW) +
      ((marginX + boxW - (splitX + rightIconBoxW)) * MM_TO_PT - rightPhoneW) / 2,
    y: yFromTop(row4Top + row4H * 0.62),
    size: fittedRightPhone,
    font: fonts.bold,
    color: burgundy,
  });

  // Optional Account Number Ribbon (Fixed 8.5mm full-width band)
  if (showAccountRibbon) {
    const ribbonTopMm = row4Top + row4H;
    const ribbonLabelText = accountLabel.toUpperCase();
    const ribbonTitleText = accountTitle ? `  |  ${accountTitle.toUpperCase()}` : '';
    const maxRibbonWPt = (boxW - 10) * MM_TO_PT;
    const labelSize = 7.2;
    let numSize = 10.5;
    const titleSize = 7.5;
    const measureTotal = () =>
      fonts.bold.widthOfTextAtSize(ribbonLabelText, labelSize) +
      8 +
      fonts.mono.widthOfTextAtSize(accountNumber, numSize) +
      (ribbonTitleText ? fonts.bold.widthOfTextAtSize(ribbonTitleText, titleSize) : 0);

    while (measureTotal() > maxRibbonWPt && numSize > 7.5) {
      numSize -= 0.4;
    }

    const totalW = measureTotal();
    let rx = xFromLeft(marginX) + (boxW * MM_TO_PT - totalW) / 2;
    const ry = yFromTop(ribbonTopMm + ribbonH * 0.64);

    page.drawText(ribbonLabelText, {
      x: rx,
      y: ry,
      size: labelSize,
      font: fonts.bold,
      color: goldLight,
    });
    rx += fonts.bold.widthOfTextAtSize(ribbonLabelText, labelSize) + 8;

    page.drawText(accountNumber, {
      x: rx,
      y: ry,
      size: numSize,
      font: fonts.mono,
      color: rgb(1, 1, 1),
    });
    rx += fonts.mono.widthOfTextAtSize(accountNumber, numSize);

    if (ribbonTitleText) {
      page.drawText(ribbonTitleText, {
        x: rx,
        y: ry,
        size: titleSize,
        font: fonts.bold,
        color: labelBg,
      });
    }
  }

  // Row 5 (Optional, Fixed 22mm): HIGH-VISIBILITY Enclosed Items List & Larger Thumbnails
  if (showBottom) {
    const row5Top = row4Top + row4H + ribbonH;
    // Orange accent rule across top of footer strip
    page.drawLine({
      start: { x: xFromLeft(marginX), y: yFromTop(row5Top) },
      end: { x: xFromLeft(marginX + boxW), y: yFromTop(row5Top) },
      thickness: 1.5,
      color: vividRed,
    });

    const bottomMode = options.postalBottomMode ?? 'both';
    const wantImages = (bottomMode === 'images' || bottomMode === 'both') && bottomImages.length > 0;
    const rawBottomText = sanitizeWinAnsi((options.postalBottomText ?? '').trim());
    const wantText = (bottomMode === 'text' || bottomMode === 'both') && Boolean(rawBottomText);

    const innerPadMm = 4;
    const maxStripWMm = boxW - innerPadMm * 2;
    const thumbBoxWMm = 16;
    const thumbBoxHMm = 16;
    const thumbGapMm = 2.2;
    const textGapMm = 4;

    const maxThumbsForSpace = wantText
      ? Math.max(0, Math.floor((maxStripWMm * 0.56 + thumbGapMm) / (thumbBoxWMm + thumbGapMm)))
      : Math.max(0, Math.floor((maxStripWMm + thumbGapMm) / (thumbBoxWMm + thumbGapMm)));
    const visibleThumbs = wantImages ? bottomImages.slice(0, maxThumbsForSpace) : [];

    let cursorXMm = marginX + innerPadMm;
    if (visibleThumbs.length > 0) {
      const thumbTopMm = row5Top + (row5H - thumbBoxHMm) / 2;
      visibleThumbs.forEach((img) => {
        page.drawRectangle({
          x: xFromLeft(cursorXMm),
          y: yFromTop(thumbTopMm + thumbBoxHMm),
          width: thumbBoxWMm * MM_TO_PT,
          height: thumbBoxHMm * MM_TO_PT,
          color: rgb(1, 1, 1),
          borderColor: burgundy,
          borderWidth: 1.1,
        });
        const innerPadPt = 0.8 * MM_TO_PT;
        const dims = img.scaleToFit(
          thumbBoxWMm * MM_TO_PT - innerPadPt * 2,
          thumbBoxHMm * MM_TO_PT - innerPadPt * 2
        );
        const ix = xFromLeft(cursorXMm) + (thumbBoxWMm * MM_TO_PT - dims.width) / 2;
        const iy =
          yFromTop(thumbTopMm + thumbBoxHMm) + (thumbBoxHMm * MM_TO_PT - dims.height) / 2;
        page.drawImage(img, {
          x: ix,
          y: iy,
          width: dims.width,
          height: dims.height,
        });
        cursorXMm += thumbBoxWMm + thumbGapMm;
      });
      if (wantText) {
        cursorXMm += textGapMm - thumbGapMm;
      }
    }

    if (wantText) {
      const textAreaWMm =
        visibleThumbs.length > 0
          ? marginX + boxW - innerPadMm - cursorXMm
          : maxStripWMm;
      const bottomFontSize = 9.8;
      const textLines = wrapTextLines(
        rawBottomText,
        Math.max(30, textAreaWMm * MM_TO_PT),
        fonts.bold,
        bottomFontSize
      ).slice(0, 3);
      const lineStepMm = 3.8;
      const headerLabel = 'ENCLOSED ITEMS';
      const headerW = fonts.bold.widthOfTextAtSize(headerLabel, 6.8);
      const headerX =
        visibleThumbs.length > 0
          ? xFromLeft(cursorXMm)
          : xFromLeft(marginX) + (boxW * MM_TO_PT - headerW) / 2;
      const contentTopMm =
        textLines.length === 1
          ? row5Top + 7.5
          : textLines.length === 2
          ? row5Top + 5.8
          : row5Top + 4.4;

      page.drawText(headerLabel, {
        x: headerX,
        y: yFromTop(contentTopMm),
        size: 6.8,
        font: fonts.bold,
        color: vividRed,
      });

      textLines.forEach((ln, idx) => {
        const lw = fonts.bold.widthOfTextAtSize(ln, bottomFontSize);
        const tx =
          visibleThumbs.length > 0
            ? xFromLeft(cursorXMm)
            : xFromLeft(marginX) + (boxW * MM_TO_PT - lw) / 2;
        page.drawText(ln, {
          x: tx,
          y: yFromTop(contentTopMm + 4.4 + idx * lineStepMm),
          size: bottomFontSize,
          font: fonts.bold,
          color: navy,
        });
      });
    }
  }

  // Optional Folded Pointed Bookmark Ribbon for Client Name / Code
  const clientRibbonText = sanitizeWinAnsi((options.clientRibbonText ?? '').trim()).toUpperCase();
  if (options.showClientRibbon && clientRibbonText) {
    const ribbonColorKey = options.clientRibbonColor ?? 'orange';
    const rFill =
      ribbonColorKey === 'purple'
        ? rgb(0.416, 0.118, 0.847)
        : ribbonColorKey === 'red'
        ? rgb(0.89, 0.118, 0.141)
        : ribbonColorKey === 'gold'
        ? rgb(0.902, 0.718, 0.306)
        : rgb(0.984, 0.349, 0.008);
    const rFold =
      ribbonColorKey === 'purple'
        ? rgb(0.204, 0.031, 0.459)
        : ribbonColorKey === 'red'
        ? rgb(0.459, 0.027, 0.043)
        : ribbonColorKey === 'gold'
        ? rgb(0.522, 0.365, 0.071)
        : rgb(0.561, 0.184, 0);
    const rText = ribbonColorKey === 'gold' ? navy : rgb(1, 1, 1);

    const rbLeft = 8.5;
    const rbTop = 6;
    const rbH = 8.8;
    const rFontSize = 8.2;
    const textW = fonts.bold.widthOfTextAtSize(clientRibbonText, rFontSize) / MM_TO_PT;
    const rbBodyW = Math.min(92, Math.max(38, textW + 11));
    const tipMm = 4.5;

    // Folded left wrap behind outer frame
    page.drawRectangle({
      x: xFromLeft(rbLeft),
      y: yFromTop(rbTop + rbH + 0.6),
      width: 3.5 * MM_TO_PT,
      height: rbH * MM_TO_PT,
      color: rFold,
    });
    // Ribbon body rectangle
    page.drawRectangle({
      x: xFromLeft(rbLeft),
      y: yFromTop(rbTop + rbH),
      width: rbBodyW * MM_TO_PT,
      height: rbH * MM_TO_PT,
      color: rFill,
    });
    // Pointed chevron arrow tip using relative SVG path coordinates
    const tipWPt = tipMm * MM_TO_PT;
    const tipHPt = rbH * MM_TO_PT;
    page.drawSvgPath(
      `M 0 0 L ${tipWPt} ${tipHPt / 2} L 0 ${tipHPt} Z`,
      {
        x: xFromLeft(rbLeft + rbBodyW),
        y: yFromTop(rbTop),
        color: rFill,
      }
    );
    drawFittedText(
      page,
      clientRibbonText,
      xFromLeft(rbLeft + 4),
      yFromTop(rbTop + rbH * 0.66),
      rFontSize,
      (rbBodyW - 6) * MM_TO_PT,
      fonts.bold,
      rText
    );
  }
}

function drawBankSlipHalfA4Slot(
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

  const crimson = rgb(0.416, 0.118, 0.847); // Brandex Purple #6A1ED8
  const gold = rgb(0.984, 0.349, 0.008); // Brandex Orange #FB5902
  const ink = rgb(0.153, 0.039, 0.329); // Deep Purple Ink #270A54
  const muted = rgb(0.39, 0.45, 0.54); // #64748B
  const border = rgb(0.79, 0.83, 0.88);
  const surface = rgb(0.969, 0.961, 0.984); // #F7F5FB

  const marginX = 11;
  const marginY = 9;
  const boxW = A4_WIDTH_MM - marginX * 2;
  const boxH = HALF_A4_HEIGHT_MM - marginY * 2;

  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + boxH),
    width: boxW * MM_TO_PT,
    height: boxH * MM_TO_PT,
    borderColor: rgb(0.357, 0.063, 0.125),
    borderWidth: 1.2,
  });

  const headerH = 12;
  page.drawRectangle({
    x: xFromLeft(marginX),
    y: yFromTop(marginY + headerH),
    width: boxW * MM_TO_PT,
    height: headerH * MM_TO_PT,
    color: crimson,
  });
  page.drawLine({
    start: { x: xFromLeft(marginX), y: yFromTop(marginY + headerH) },
    end: { x: xFromLeft(marginX + boxW), y: yFromTop(marginY + headerH) },
    thickness: 1.5,
    color: gold,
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
    color: rgb(0.99, 0.9, 0.54),
  });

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
    crimson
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

  page.drawText('FROM (APPLICANT / SENDER)', {
    x: xFromLeft(colSplitX + 4),
    y: yFromTop(addrTop + 5.5),
    size: 7.2,
    font: fonts.bold,
    color: muted,
  });
  drawFittedText(
    page,
    item.senderName || 'BRANDEX LAW ASSOCIATES',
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
    crimson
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

  const botTop = instTop + instH;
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

  void pageWidthPt;
}

export async function exportDispatchLabelsPdf(params: {
  items: DispatchLabelItem[];
  options: LabelOptions;
  customFont?: CustomFontAsset | null;
}): Promise<Uint8Array> {
  const { items, options, customFont = null } = params;
  if (items.length === 0) {
    throw new Error('Select at least one record to generate dispatch labels.');
  }

  const outPdf = await PDFDocument.create();
  const fonts = await embedSelectedPdfFonts(
    outPdf,
    options.fontFamily ?? 'helvetica',
    customFont
  );

  let embeddedLogo: PDFImage | null = null;
  const embeddedBottomImages: PDFImage[] = [];

  if (options.labelStyle === 'postal-tag') {
    try {
      if (options.customLogoDataUrl) {
        embeddedLogo = await embedImageDataUrl(outPdf, options.customLogoDataUrl);
      } else {
        const logoUrl =
          BRANDEX_LOGOS[options.brandexLogo]?.src ?? BRANDEX_LOGOS['modern-horizontal'].src;
        const logoBytes = await fetchBytes(logoUrl);
        embeddedLogo = await outPdf.embedJpg(logoBytes);
      }
    } catch {
      embeddedLogo = null;
    }

    if (
      options.showPostalBottomStrip &&
      (options.postalBottomMode === 'images' || options.postalBottomMode === 'both')
    ) {
      for (const bImg of options.postalBottomImages ?? []) {
        const embedded = await embedImageDataUrl(outPdf, bImg.dataUrl);
        if (embedded) embeddedBottomImages.push(embedded);
      }
    }
  }

  const a4W = A4_WIDTH_MM * MM_TO_PT;
  const a4H = A4_HEIGHT_MM * MM_TO_PT;
  const halfH = HALF_A4_HEIGHT_MM * MM_TO_PT;

  const drawSlot = (page: PDFPage, item: DispatchLabelItem, topMm: number, pageH: number) => {
    if (options.labelStyle === 'postal-tag') {
      drawPostalTagHalfA4Slot(
        page,
        item,
        topMm,
        options,
        fonts,
        embeddedLogo,
        embeddedBottomImages,
        pageH
      );
    } else {
      drawBankSlipHalfA4Slot(page, item, topMm, options, fonts, a4W, pageH);
    }
  };

  if (options.layoutMode === 'single-half-a4') {
    for (const item of items) {
      const page = outPdf.addPage([a4W, halfH]);
      drawSlot(page, item, 0, halfH);
    }
  } else {
    for (let i = 0; i < items.length; i += 2) {
      const page = outPdf.addPage([a4W, a4H]);
      drawSlot(page, items[i], 0, a4H);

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
        drawSlot(page, items[i + 1], HALF_A4_HEIGHT_MM, a4H);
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
