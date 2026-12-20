import React, { useRef } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { CustomFontAsset, FontFamilyOption } from '../types';
import { BUILTIN_FONT_LABELS, getCssFontFamily } from '../utils/fontManager';

interface FontControlPanelProps {
  fontFamily: FontFamilyOption;
  customFontId: string | null;
  customFonts: CustomFontAsset[];
  onChangeFont: (family: FontFamilyOption, customFontId: string | null) => void;
  onUploadCustomFont: (file?: File) => Promise<void>;
  onDeleteCustomFont?: (fontId: string) => void;
  label?: string;
}

export const FontControlPanel: React.FC<FontControlPanelProps> = ({
  fontFamily,
  customFontId,
  customFonts,
  onChangeFont,
  onUploadCustomFont,
  onDeleteCustomFont,
  label = 'Font Family',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const activeCustom =
    fontFamily === 'custom' ? customFonts.find((f) => f.id === customFontId) ?? customFonts[0] : null;

  const selectValue = fontFamily === 'custom' && activeCustom ? `custom:${activeCustom.id}` : fontFamily;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1424] hover:underline cursor-pointer"
        >
          <Upload className="w-3 h-3" />
          Upload Font
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".ttf,.otf,.woff,.woff2"
        className="hidden"
        onChange={(e) => {
          onUploadCustomFont(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <select
        value={selectValue}
        onChange={(e) => {
          const val = e.target.value;
          if (val.startsWith('custom:')) {
            onChangeFont('custom', val.slice(7));
          } else {
            onChangeFont(val as FontFamilyOption, customFontId);
          }
        }}
        style={{ fontFamily: getCssFontFamily(fontFamily, activeCustom) }}
        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-[#7A1424]"
      >
        <optgroup label="Standard Print Fonts">
          {(Object.keys(BUILTIN_FONT_LABELS) as Exclude<FontFamilyOption, 'custom'>[]).map((key) => (
            <option key={key} value={key}>
              {BUILTIN_FONT_LABELS[key]}
            </option>
          ))}
        </optgroup>
        {customFonts.length > 0 && (
          <optgroup label="Uploaded Custom Fonts">
            {customFonts.map((cf) => (
              <option key={cf.id} value={`custom:${cf.id}`}>
                {cf.name} (.{cf.format})
              </option>
            ))}
          </optgroup>
        )}
      </select>

      {activeCustom && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate">
            Active: <span className="font-medium text-slate-700">{activeCustom.fileName}</span>
            {(activeCustom.format === 'woff' || activeCustom.format === 'woff2') &&
              ' (preview/print only; use .ttf/.otf for PDF)'}
          </span>
          {onDeleteCustomFont && (
            <button
              type="button"
              onClick={() => onDeleteCustomFont(activeCustom.id)}
              title="Remove custom font"
              className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
