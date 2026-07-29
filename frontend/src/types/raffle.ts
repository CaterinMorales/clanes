import type { Moneda } from './donation';

export type SorteoTipo = 'AZAR' | 'TICKETS' | 'RANKING';
export type SorteoEstado = 'BORRADOR' | 'PUBLICADO' | 'EN_CURSO' | 'FINALIZADO';
export type TicketCriterio = 'DONACION_ORO' | 'DONACION_PERLAS' | 'ASISTENCIA_GUERRA';
export type RankingCriterio =
  | 'CANTIDAD_DONACIONES_ORO'
  | 'CANTIDAD_DONACIONES_PERLAS'
  | 'CANTIDAD_GUERRAS';
export type GanadorEstado = 'VALIDO' | 'ANULADO';

export interface SorteoPremio {
  id: string;
  nombre: string;
  descripcion: string | null;
  imagenUrl: string | null;
  orden: number;
  cantidadAlAgua: number;
}

export interface SorteoParticipante {
  id: string;
  shipId: string;
}

export interface SorteoReglaTicket {
  id: string;
  criterio: TicketCriterio;
  montoPorTicket: string;
  fechaDesde: string;
  fechaHasta: string;
}

export interface SorteoCriterioRanking {
  id: string;
  criterio: RankingCriterio;
  fechaDesde: string;
  fechaHasta: string;
}

export interface SorteoGanador {
  id: string;
  premioId: string;
  shipId: string;
  fecha: string;
  estado: GanadorEstado;
  ship: {
    id: string;
    nombre: string;
    idCuenta: string;
  };
}

/** Forma cruda que devuelven `sortear`/`tirarAlAgua`/`asignarPorRanking` — sin el `ship` incluido. */
export interface SorteoGanadorRaw {
  id: string;
  sorteoId: string;
  premioId: string;
  shipId: string;
  fecha: string;
  estado: GanadorEstado;
}

export interface Sorteo {
  id: string;
  titulo: string;
  descripcion: string;
  imagenUrl: string | null;
  tipo: SorteoTipo;
  estado: SorteoEstado;
  fechaInicio: string;
  incluirTodosLosBarcos: boolean;
  visibleParaJugadores: boolean;
  createdAt: string;
  updatedAt: string;
  premios: SorteoPremio[];
  participantes: SorteoParticipante[];
  reglasTicket: SorteoReglaTicket[];
  criteriosRanking: SorteoCriterioRanking[];
  ganadores: SorteoGanador[];
}

export interface ParticipanteAzar {
  shipId: string;
  nombreBarco: string;
  idCuenta: string;
}

export interface FaltanParaProximoTicket {
  moneda: Moneda;
  monto: number;
}

export interface ProgresoProximoTicket {
  moneda: Moneda;
  actual: number;
  total: number;
}

export interface ParticipanteTickets extends ParticipanteAzar {
  tickets: number;
  faltanParaProximoTicket: FaltanParaProximoTicket[];
  progresoProximoTicket: ProgresoProximoTicket[];
}

export interface ParticipanteRanking extends ParticipanteAzar {
  valor: number;
}

export type SorteoParticipantesResponse =
  | { tipo: 'AZAR'; participantes: ParticipanteAzar[] }
  | { tipo: 'TICKETS'; participantes: ParticipanteTickets[] }
  | { tipo: 'RANKING'; participantes: ParticipanteRanking[] };
