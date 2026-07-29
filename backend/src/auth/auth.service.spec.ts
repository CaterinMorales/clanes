import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
  };
  let discordNotifierService: {
    enviarGeneral: jest.Mock;
    enviarAccionAdmin: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    discordNotifierService = {
      enviarGeneral: jest.fn(),
      enviarAccionAdmin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: { sign: jest.fn(() => 'signed-jwt') },
        },
        { provide: DiscordNotifierService, useValue: discordNotifierService },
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

    it('avisa por el canal de acciones de Discord al crear un usuario nuevo', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        ...googleProfile,
        rol: 'JUGADOR',
        estado: 'PENDIENTE',
      });

      await service.validateGoogleUser(googleProfile);

      expect(discordNotifierService.enviarAccionAdmin).toHaveBeenCalledWith(
        expect.stringContaining(googleProfile.email),
      );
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
      expect(discordNotifierService.enviarAccionAdmin).not.toHaveBeenCalled();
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
        rachaActual: 0,
        rachaMaxima: 0,
        ultimaFechaRacha: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = service.login(user);

      expect(result).toEqual({ accessToken: 'signed-jwt' });
    });
  });

  describe('actualizarRacha', () => {
    function buildUser(overrides: {
      estado?: 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' | 'DESACTIVADO';
      rachaActual?: number;
      rachaMaxima?: number;
      ultimaFechaRacha?: Date | null;
    }) {
      return {
        id: 'user-1',
        email: 'jugador@example.com',
        nombre: 'Jugador de prueba',
        googleId: 'google-123',
        rol: 'JUGADOR' as const,
        estado: 'APROBADO' as const,
        onboardingVisto: true,
        rachaActual: 0,
        rachaMaxima: 0,
        ultimaFechaRacha: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        ...overrides,
      };
    }

    afterEach(() => {
      jest.useRealTimers();
    });

    it('un jugador APROBADO en su primer ingreso arranca la racha en 1', async () => {
      const user = buildUser({ ultimaFechaRacha: null });
      jest.useFakeTimers().setSystemTime(new Date('2026-07-10T15:00:00.000Z'));
      prisma.user.update.mockResolvedValue({
        ...user,
        rachaActual: 1,
        rachaMaxima: 1,
      });

      const result = await service.actualizarRacha(user);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: {
          rachaActual: 1,
          rachaMaxima: 1,
          ultimaFechaRacha: new Date('2026-07-10T15:00:00.000Z'),
        },
      });
      expect(result.rachaActual).toBe(1);
    });

    it('un día repetido no llama a update', async () => {
      const user = buildUser({
        rachaActual: 3,
        rachaMaxima: 3,
        ultimaFechaRacha: new Date('2026-07-10T13:00:00.000Z'),
      });
      jest.useFakeTimers().setSystemTime(new Date('2026-07-10T14:00:00.000Z'));

      const result = await service.actualizarRacha(user);

      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(result).toBe(user);
    });

    it('un jugador no APROBADO no cuenta actividad', async () => {
      const user = buildUser({ estado: 'PENDIENTE', ultimaFechaRacha: null });

      const result = await service.actualizarRacha(user);

      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(result).toBe(user);
    });
  });
});
