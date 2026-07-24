export type NotificationType =
  | 'INGRESO_APROBADO'
  | 'INGRESO_RECHAZADO'
  | 'DONACION_APROBADA'
  | 'DONACION_RECHAZADA'
  | 'OBLIGACION_GENERADA'
  | 'DISENO_DISPONIBLE';

export interface NotificationRow {
  id: string;
  tipo: NotificationType;
  mensaje: string;
  leida: boolean;
  referenciaId: string | null;
  createdAt: string;
}
