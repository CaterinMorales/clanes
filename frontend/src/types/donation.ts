export type DonationType = 'OPCIONAL' | 'OBLIGATORIA' | 'MULTA';
export type DonationStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export type Moneda = 'ORO' | 'PERLAS';

export interface DonationRow {
  id: string;
  barco: string;
  monto: string;
  moneda: string;
  fecha: string;
  motivo: string;
  tipo: DonationType;
  estado: DonationStatus;
  evidenciaUrl: string | null;
}

export interface MyDonationRow {
  id: string;
  monto: string;
  moneda: string;
  fecha: string;
  motivo: string;
  tipo: DonationType;
  estado: DonationStatus;
  evidenciaUrl: string | null;
  comentarioAdmin: string | null;
  motivoRechazo: string | null;
}

export interface Donation {
  id: string;
  userId: string;
  monto: string;
  moneda: string;
  fecha: string;
  motivo: string;
  tipo: DonationType;
  estado: DonationStatus;
  evidenciaUrl: string | null;
  comentarioAdmin: string | null;
  motivoRechazo: string | null;
  createdAt: string;
  updatedAt: string;
}
