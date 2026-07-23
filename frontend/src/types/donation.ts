export type DonationType = 'OPCIONAL' | 'OBLIGATORIA' | 'MULTA';
export type DonationStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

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
