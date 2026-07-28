import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { User } from '../generated/prisma/client';
import { calcularNuevaRacha } from './racha.utils';

export interface GoogleProfile {
  googleId: string;
  email: string;
  nombre: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateGoogleUser(profile: GoogleProfile): Promise<User> {
    const existing = await this.prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.user.create({
      data: {
        googleId: profile.googleId,
        email: profile.email,
        nombre: profile.nombre,
      },
    });
  }

  /**
   * Actualiza la racha de ingreso diario del usuario, si corresponde. Solo
   * cuenta actividad de jugadores `APROBADO` — nunca reactiva ni cuenta
   * para `PENDIENTE`/`RECHAZADO`/`DESACTIVADO`.
   */
  async actualizarRacha(user: User): Promise<User> {
    if (user.estado !== 'APROBADO') {
      return user;
    }

    const nuevaRacha = calcularNuevaRacha(user, new Date());
    if (!nuevaRacha) {
      return user;
    }

    return this.prisma.user.update({
      where: { id: user.id },
      data: nuevaRacha,
    });
  }

  login(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      rol: user.rol,
      estado: user.estado,
    };
    return { accessToken: this.jwtService.sign(payload) };
  }
}
