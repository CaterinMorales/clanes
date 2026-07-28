export type NivelCondicion = 'IGUAL' | 'MAYOR_IGUAL' | 'MENOR_IGUAL';

export interface DonationRule {
  id: string;
  monto: string;
  moneda: string;
  motivo: string;
  condicion: NivelCondicion;
  nivel: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDonationRuleResult {
  rule: DonationRule;
  donacionesGeneradas: number;
}

export interface DonationRuleSummary extends DonationRule {
  donacionesGeneradas: number;
  donacionesAprobadas: number;
  donacionesPendientes: number;
  shipIdsAplicados: string[];
}
