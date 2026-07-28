import { useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';
import {
  formatMontoDisplay,
  mapCursorToFormatted,
  parseMontoValue,
  sanitizeMontoInput,
} from './MontoInput.utils';

type MontoInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type' | 'inputMode'
> & {
  value: number;
  onChange: (value: number) => void;
};

function numberToSanitized(value: number): string {
  if (Number.isNaN(value)) {
    return '';
  }
  const rounded = Math.round(value * 100) / 100;
  const [intPart, decPart] = rounded.toString().split('.');
  return decPart ? `${intPart},${decPart}` : intPart;
}

export function MontoInput({ value, onChange, ...rest }: MontoInputProps) {
  const [prevValue, setPrevValue] = useState(value);
  const [sanitizedText, setSanitizedText] = useState(() =>
    numberToSanitized(value),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCursorRef = useRef<number | null>(null);

  if (!Object.is(value, prevValue)) {
    setPrevValue(value);
    setSanitizedText(numberToSanitized(value));
  }

  useLayoutEffect(() => {
    if (pendingCursorRef.current !== null && inputRef.current) {
      inputRef.current.setSelectionRange(
        pendingCursorRef.current,
        pendingCursorRef.current,
      );
      pendingCursorRef.current = null;
    }
  });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const rawText = input.value;
    const cursorPosBefore = input.selectionStart ?? rawText.length;
    const rawCursorInSanitized = sanitizeMontoInput(
      rawText.slice(0, cursorPosBefore),
    ).length;
    const newSanitized = sanitizeMontoInput(rawText);
    const newNumeric = parseMontoValue(newSanitized);

    pendingCursorRef.current = mapCursorToFormatted(
      newSanitized,
      rawCursorInSanitized,
    );
    setSanitizedText(newSanitized);
    setPrevValue(newNumeric);
    onChange(newNumeric);
  }

  return (
    <input
      {...rest}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      value={formatMontoDisplay(sanitizedText)}
      onChange={handleChange}
    />
  );
}
