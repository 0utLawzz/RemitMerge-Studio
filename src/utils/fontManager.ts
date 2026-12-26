import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFFont, StandardFonts } from 'pdf-lib';
import { CustomFontAsset, FontFamilyOption } from '../types';

const loadedFamilies = new Set<string>();

export const BUILTIN_FONT_LABELS: Record<Exclude<FontFamilyOption, 'custom'>, string> = {
  helvetica: 'Helvetica / Arial (Clean Sans)',
  times: 'Times New Roman (Classic Serif)',
  courier: 'Courier New (Typewriter Mono)',
  square: 'Orbitron (Square Tech Display)',
  chakra: 'Chakra Petch (Angular Square)',
  oswald: 'Oswald (Bold Condensed)',
  montserrat: 'Montserrat (Modern Geometric)',
  cinzel: 'Cinzel (Classic Legal Serif)',
  space: 'Space Grotesk (Sharp Modern)',
};

export function getCssFontFamily(
  fontFamily: FontFamilyOption,
  customFont?: CustomFontAsset | null
): string {
  if (fontFamily === 'custom' && customFont) {
    return `"${customFont.familyName}", Helvetica, Arial, sans-serif`;
  }
  switch (fontFamily) {
    case 'times':
      return '"Times New Roman", Georgia, serif';
    case 'courier':
      return '"Courier New", "IBM Plex Mono", monospace';
    case 'square':
      return '"Orbitron", "Chakra Petch", sans-serif';
    case 'chakra':
      return '"Chakra Petch", "Space Grotesk", sans-serif';
    case 'oswald':
      return '"Oswald", "Montserrat", sans-serif';
    case 'montserrat':
      return '"Montserrat", "DM Sans", sans-serif';
    case 'cinzel':
      return '"Cinzel", "Playfair Display", Georgia, serif';
    case 'space':
      return '"Space Grotesk", "DM Sans", sans-serif';
    case 'helvetica':
    default:
      return 'Helvetica, Arial, sans-serif';
  }
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function registerBrowserFont(asset: CustomFontAsset): Promise<void> {
  if (typeof document === 'undefined' || !('FontFace' in window)) return;
  if (loadedFamilies.has(asset.familyName)) return;

  try {
    const bytes = dataUrlToUint8Array(asset.dataUrl);
    const face = new FontFace(asset.familyName, bytes.buffer as ArrayBuffer);
    await face.load();
    document.fonts.add(face);
    loadedFamilies.add(asset.familyName);
  } catch (err) {
    console.warn('Could not register custom font face:', asset.name, err);
  }
}

export async function fileToCustomFontAsset(file: File): Promise<CustomFontAsset> {
  const extMatch = file.name.toLowerCase().match(/\.(ttf|otf|woff2?)$/);
  if (!extMatch) {
    throw new Error('Please upload a .ttf, .otf, .woff, or .woff2 font file.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Font file is larger than 4 MB. Please choose a smaller font file.');
  }

  const format = extMatch[1] as CustomFontAsset['format'];
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read font file.'));
    reader.readAsDataURL(file);
  });

  const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[_-]+/g, ' ').trim();
  const id = `font-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const familyName = `UserFont_${id.replace(/[^a-zA-Z0-9]/g, '')}`;

  const asset: CustomFontAsset = {
    id,
    name: cleanName || 'Custom Font',
    familyName,
    fileName: file.name,
    format,
    dataUrl,
  };

  await registerBrowserFont(asset);
  return asset;
}

export async function embedSelectedPdfFonts(
  pdfDoc: PDFDocument,
  fontFamily: FontFamilyOption,
  customFont?: CustomFontAsset | null
): Promise<{ regular: PDFFont; bold: PDFFont; mono: PDFFont; usedFallback: boolean }> {
  const mono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  if (fontFamily === 'custom' && customFont) {
    if (customFont.format === 'ttf' || customFont.format === 'otf') {
      try {
        pdfDoc.registerFontkit(fontkit);
        const fontBytes = dataUrlToUint8Array(customFont.dataUrl);
        const embedded = await pdfDoc.embedFont(fontBytes, { subset: false });
        return { regular: embedded, bold: embedded, mono, usedFallback: false };
      } catch (err) {
        console.warn('PDF custom font embed failed, falling back to Helvetica:', err);
      }
    }
    const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    return { regular, bold, mono, usedFallback: true };
  }

  if (fontFamily === 'times' || fontFamily === 'cinzel') {
    const regular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const bold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    return { regular, bold, mono, usedFallback: fontFamily === 'cinzel' };
  }

  if (fontFamily === 'courier' || fontFamily === 'square') {
    const regular = await pdfDoc.embedFont(StandardFonts.Courier);
    const bold = await pdfDoc.embedFont(StandardFonts.CourierBold);
    return { regular, bold, mono, usedFallback: fontFamily === 'square' };
  }

  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  return {
    regular,
    bold,
    mono,
    usedFallback: fontFamily !== 'helvetica',
  };
}
