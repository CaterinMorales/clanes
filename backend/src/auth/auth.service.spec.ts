import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: { findUnique: jest.Mock; create: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: { sign: jest.fn(() => 'signed-jwt') },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('validateGoogleUser', () => {
    const googleProfile = {
      googleId: 'google-123',
      email: 'jugador@example.com',
      nombre: 'Jugador de prueba',
    };

    it('crea un usuario nuevo con estado PENDIENTE si no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        ...googleProfile,
        rol: 'JUGADOR',
        estado: 'PENDIENTE',
      });

      const result = await service.validateGoogleUser(googleProfile);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { googleId: googleProfile.googleId },
      });
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: googleProfile,
      });
      expect(result.estado).toBe('PENDIENTE');
    });

    it('retorna el usuario existente sin duplicarlo si ya está registrado', async () => {
      const existingUser = {
        id: 'user-1',
        ...googleProfile,
        rol: 'JUGADOR',
        estado: 'APROBADO',
      };
      prisma.user.findUnique.mockResolvedValue(existingUser);

      const result = await service.validateGoogleUser(googleProfile);

      expect(result).toBe(existingUser);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('firma un JWT con el payload del usuario', () => {
      const user = {
        id: 'user-1',
        email: 'jugador@example.com',
        nombre: 'Jugador de prueba',
        googleId: 'google-123',
        rol: 'JUGADOR' as const,
        estado: 'PENDIENTE' as const,
        onboardingVisto: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = service.login(user);

      expect(result).toEqual({ accessToken: 'signed-jwt' });
    });
  });
});
