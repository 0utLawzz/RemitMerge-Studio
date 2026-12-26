import React from 'react';
import {
  CURRENCY_CHECKBOX_POSITIONS,
  DEFAULT_FRONT_IMAGE,
  MODE_CHECKBOX_POSITIONS,
  PURPOSE_CHECKBOX_POSITIONS,
  resolveRecordFieldValue,
} from '../data/defaultData';
import {
  BatchDefaults,
  CustomFontAsset,
  FieldPlacement,
  PrintOptions,
  RemittanceRecord,
} from '../types';
import { getCssFontFamily } from '../utils/fontManager';

interface MergedFormSheetProps {
  record: RemittanceRecord;
  defaults: BatchDefaults;
  placements: FieldPlacement[];
  printOptions: PrintOptions;
  customFont?: CustomFontAsset | null;
  backgroundUrl?: string | null;
  interactive?: boolean;
  activeFieldId?: string | null;
  zoom?: number;
  onSelectField?: (fieldId: string) => void;
  onMoveField?: (fieldId: string, nextXMm: number, nextYMm: number) => void;
}

const PX_PER_MM = 96 / 25.4;

export const MergedFormSheet: React.FC<MergedFormSheetProps> = ({
  record,
  defaults,
  placements,
  printOptions,
  customFont = null,
  backgroundUrl,
  interactive = false,
  activeFieldId = null,
  zoom = 1,
  onSelectField,
  onMoveField,
}) => {
  const ox = printOptions.globalOffsetXMm;
  const oy = printOptions.globalOffsetYMm;
  const imgSrc = backgroundUrl || DEFAULT_FRONT_IMAGE;
  const fontScale = printOptions.fontScale ?? 1;
  const cssFontFamily = getCssFontFamily(printOptions.fontFamily ?? 'helvetica', customFont);

  const startDrag = (e: React.PointerEvent, field: FieldPlacement) => {
    if (!interactive || !onMoveField) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectField?.(field.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = field.xMm;
    const origY = field.yMm;

    const handleMove = (moveEvent: PointerEvent) => {
      const dxMm = (moveEvent.clientX - startX) / (PX_PER_MM * zoom);
      const dyMm = (moveEvent.clientY - startY) / (PX_PER_MM * zoom);
      const nextX = Math.max(0, Math.min(205, Number((origX + dxMm).toFixed(1))));
      const nextY = Math.max(0, Math.min(292, Number((origY + dyMm).toFixed(1))));
      onMoveField(field.id, nextX, nextY);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div
      className="relative bg-white select-none overflow-hidden"
      style={{
        width: '210mm',
        height: '297mm',
      }}
      onClick={() => interactive && onSelectField?.('')}
    >
      {printOptions.includeBackground && (
        <img
          src={imgSrc}
          alt="Remittance Application Form Background"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
        />
      )}

      {placements.map((field) => {
        if (!field.visible) return null;
        const isSelected = interactive && activeFieldId === field.id;

        if (field.id === 'modeCheck') {
          const mode = record.modeOfTransaction ?? defaults.modeOfTransaction;
          const pos = MODE_CHECKBOX_POSITIONS[mode];
          if (!pos) return null;
          return (
            <div
              key={field.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectField?.(field.id);
              }}
              style={{
                position: 'absolute',
                left: `${pos.xMm + ox}mm`,
                top: `${pos.yMm + oy}mm`,
                transform: 'translate(-50%, -65%)',
                color: printOptions.textColor,
              }}
              className={`leading-none ${
                interactive ? 'cursor-pointer hover:bg-[#6A1ED8]/10 rounded px-0.5' : ''
              } ${isSelected ? 'ring-1 ring-[#6A1ED8] bg-[#6A1ED8]/10' : ''}`}
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path
                  d="M2.5 7.5L5.5 10.5L11.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }

        if (field.id === 'currencyCheck') {
          const curr = record.currency ?? defaults.currency;
          const pos = CURRENCY_CHECKBOX_POSITIONS[curr];
          if (!pos) return null;
          return (
            <div
              key={field.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectField?.(field.id);
              }}
              style={{
                position: 'absolute',
                left: `${pos.xMm + ox}mm`,
                top: `${pos.yMm + oy}mm`,
                transform: 'translate(-50%, -65%)',
                color: printOptions.textColor,
              }}
              className={`leading-none ${
                interactive ? 'cursor-pointer hover:bg-[#6A1ED8]/10 rounded px-0.5' : ''
              } ${isSelected ? 'ring-1 ring-[#6A1ED8] bg-[#6A1ED8]/10' : ''}`}
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path
                  d="M2.5 7.5L5.5 10.5L11.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }

        if (field.id === 'purposeCheck') {
          const purpose = record.purpose ?? defaults.purpose;
          const pos = PURPOSE_CHECKBOX_POSITIONS[purpose];
          if (!pos) return null;
          return (
            <div
              key={field.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectField?.(field.id);
              }}
              style={{
                position: 'absolute',
                left: `${pos.xMm + ox}mm`,
                top: `${pos.yMm + oy}mm`,
                transform: 'translate(-50%, -65%)',
                color: printOptions.textColor,
              }}
              className={`leading-none ${
                interactive ? 'cursor-pointer hover:bg-[#6A1ED8]/10 rounded px-0.5' : ''
              } ${isSelected ? 'ring-1 ring-[#6A1ED8] bg-[#6A1ED8]/10' : ''}`}
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path
                  d="M2.5 7.5L5.5 10.5L11.5 3.5"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }

        const value = resolveRecordFieldValue(record, defaults, field.id, printOptions);
        const displayValue = value || (interactive ? `[${field.label}]` : '');
        if (!displayValue) return null;

        if (field.id === 'accountNumber14') {
          const digits = value.padEnd(interactive && !value ? 14 : 0, '•').slice(0, 14);
          if (!value && !interactive) return null;
          const pitch = field.boxPitchMm ?? 4.02;
          const gapAfter = field.boxGapAfterIndex ?? 4;
          const gapMm = field.boxGapMm ?? 1.75;

          return (
            <div
              key={field.id}
              onPointerDown={(e) => startDrag(e, field)}
              style={{
                position: 'absolute',
                left: `${field.xMm + ox}mm`,
                top: `${field.yMm + oy}mm`,
                transform: 'translateY(-82%)',
                fontSize: `${Number((field.fontSizePt * fontScale).toFixed(2))}pt`,
                fontFamily: cssFontFamily,
                fontWeight: printOptions.boldText ? 700 : 400,
                color: value ? printOptions.textColor : '#94A3B8',
                lineHeight: 1,
                width: `${14 * pitch + gapMm}mm`,
                height: '5mm',
              }}
              className={`${interactive ? 'cursor-move hover:bg-[#6A1ED8]/10' : ''} ${
                isSelected ? 'ring-1 ring-[#6A1ED8] bg-[#6A1ED8]/10' : ''
              }`}
            >
              {Array.from({ length: digits.length }).map((_, i) => {
                const extraGap = i >= gapAfter ? gapMm : 0;
                return (
                  <span
                    key={i}
                    style={{
                      position: 'absolute',
                      left: `${i * pitch + extraGap}mm`,
                      bottom: 0,
                      lineHeight: 1,
                    }}
                  >
                    {digits[i]}
                  </span>
                );
              })}
            </div>
          );
        }

        return (
          <div
            key={field.id}
            onPointerDown={(e) => startDrag(e, field)}
            style={{
              position: 'absolute',
              left: `${field.xMm + ox}mm`,
              top: `${field.yMm + oy}mm`,
              transform: 'translateY(-82%)',
              fontSize: `${Number((field.fontSizePt * fontScale).toFixed(2))}pt`,
              maxWidth: field.maxWidthMm ? `${field.maxWidthMm}mm` : undefined,
              fontFamily: cssFontFamily,
              fontWeight: printOptions.boldText ? 700 : 400,
              color: value ? printOptions.textColor : '#94A3B8',
              opacity: value ? 1 : 0.45,
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
            className={`${
              interactive ? 'cursor-move hover:bg-[#6A1ED8]/10 rounded-xs px-0.5' : ''
            } ${isSelected ? 'ring-1 ring-[#6A1ED8] bg-[#6A1ED8]/10 z-10' : ''}`}
            title={interactive ? `${field.label} — drag to reposition` : undefined}
          >
            {displayValue}
          </div>
        );
      })}
    </div>
  );
};
