import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { User } from '../../generated/prisma/client';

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
