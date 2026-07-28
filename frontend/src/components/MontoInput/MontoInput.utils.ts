const MAX_DECIMAL_DIGITS = 2;

function formatIntegerPart(digits: string): string {
  if (!digits) {
    return '';
  }
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Deja solo dígitos y, como mucho, una coma decimal (la primera que
 * aparezca; el resto de las comas se descartan). Cualquier otro
 * carácter (incluido el punto de miles) se ignora. También quita ceros
 * a la izquierda de la parte entera (ej. "0150000" -> "150000") para
 * que escribir sobre un valor inicial en 0 no arrastre ese cero.
 */
export function sanitizeMontoInput(text: string): string {
  const onlyDigitsAndCommas = text.replace(/[^0-9,]/g, '');
  const firstComma = onlyDigitsAndCommas.indexOf(',');
  const withSingleComma =
    firstComma === -1
      ? onlyDigitsAndCommas
      : onlyDigitsAndCommas.slice(0, firstComma + 1) +
        onlyDigitsAndCommas.slice(firstComma + 1).replace(/,/g, '');

  const commaIndex = withSingleComma.indexOf(',');
  const intPart =
    commaIndex === -1 ? withSingleComma : withSingleComma.slice(0, commaIndex);
  const rest = commaIndex === -1 ? '' : withSingleComma.slice(commaIndex);

  return intPart.replace(/^0+(?=\d)/, '') + rest;
}

/**
 * A partir de un texto ya "saneado" (`sanitizeMontoInput`), arma la
 * representación visual con separador de miles (ej. "1500," -> "1.500,").
 */
export function formatMontoDisplay(sanitized: string): string {
  const commaIndex = sanitized.indexOf(',');
  if (commaIndex === -1) {
    return formatIntegerPart(sanitized);
  }
  const intDigits = sanitized.slice(0, commaIndex);
  const decDigits = sanitized.slice(commaIndex + 1, commaIndex + 1 + MAX_DECIMAL_DIGITS);
  return `${formatIntegerPart(intDigits)},${decDigits}`;
}

/**
 * Convierte un texto saneado en el valor numérico crudo que debe
 * exponerse hacia el formulario/API. Un texto vacío (o solo la coma)
 * se expone como `NaN`, igual que un `<input type="number">` vacío con
 * `valueAsNumber: true` — así los formularios existentes (validación
 * `z.number()`) no necesitan cambiar su criterio de "campo vacío".
 */
export function parseMontoValue(sanitized: string): number {
  const commaIndex = sanitized.indexOf(',');
  if (commaIndex === -1) {
    return sanitized === '' ? NaN : Number(sanitized);
  }
  const intDigits = sanitized.slice(0, commaIndex) || '0';
  const decDigits = sanitized.slice(commaIndex + 1, commaIndex + 1 + MAX_DECIMAL_DIGITS);
  return Number(`${intDigits}.${decDigits || '0'}`);
}

/**
 * Dado el texto saneado completo y la posición del cursor dentro del
 * texto *sin formatear* (antes de agregar los puntos de miles), calcula
 * dónde debe quedar el cursor en el texto ya formateado, contando
 * cuántos separadores de miles quedan antes de esa posición.
 */
export function mapCursorToFormatted(
  sanitized: string,
  rawCursor: number,
): number {
  const commaIndex = sanitized.indexOf(',');
  const intLen = commaIndex === -1 ? sanitized.length : commaIndex;
  const clampedIntCursor = Math.min(rawCursor, intLen);

  let separators = 0;
  for (let i = 1; i < clampedIntCursor; i++) {
    if ((intLen - i) % 3 === 0) {
      separators += 1;
    }
  }

  return rawCursor + separators;
}
