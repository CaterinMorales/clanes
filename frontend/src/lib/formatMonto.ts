const montoFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2,
});

export function formatMonto(valor: number | string): string {
  const numero = typeof valor === 'string' ? Number(valor) : valor;
  if (Number.isNaN(numero)) {
    return '';
  }
  return montoFormatter.format(numero);
}
