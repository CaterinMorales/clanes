export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'JUGADOR';
export type UserStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'DESACTIVADO';

export interface User {
  id: string;
  email: string;
  nombre: string;
  googleId: string;
  rol: Role;
  estado: UserStatus;
  onboardingVisto: boolean;
  rachaActual: number;
  rachaMaxima: number;
  ultimaFechaRacha: string | null;
  createdAt: string;
  updatedAt: string;
}
