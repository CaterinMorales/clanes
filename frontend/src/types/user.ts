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
  createdAt: string;
  updatedAt: string;
}
