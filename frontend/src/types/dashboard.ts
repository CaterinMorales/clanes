import type { Moneda } from './donation';

export interface TotalPorMoneda {
  moneda: Moneda;
  total: number;
}

export interface RankingBarco {
  shipId: string;
  nombreBarco: string;
  idCuenta: string;
  total: number;
}

export interface MovimientoReciente {
  tipo: 'DONACION' | 'RETORNO';
  id: string;
  shipId: string;
  nombreBarco: string;
  idCuenta: string;
  monto: number;
  moneda: Moneda;
  motivo: string | null;
  tipoDonacion: string | null;
  fecha: string;
}

export interface DashboardResumen {
  totalesPorMoneda: TotalPorMoneda[];
  rankingBarcos: Record<Moneda, RankingBarco[]>;
  actividadReciente: MovimientoReciente[];
}
