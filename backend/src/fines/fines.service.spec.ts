import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { FinesService } from './fines.service';
import type { CreateFineInput } from './fines.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

describe('FinesService', () => {
  let service: FinesService;
  let prisma: {
    ship: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let tx: {
    donation: { createMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };
  let discordNotifierService: {
    enviarGeneral: jest.Mock;
    enviarAccionAdmin: jest.Mock;
  };

  const fechaFutura = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();
  const fechaPasada = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();

  const validInput: CreateFineInput = {
    monto: 20,
    moneda: 'ORO',
    motivo: 'Incumplimiento de norma del clan',
    fechaLimite: fechaFutura,
    paraTodos: false,
    shipIds: ['ship-1', 'ship-2'],
  };

  beforeEach(async () => {
    tx = {
      donation: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };

    prisma = {
      ship: { findMany: jest.fn() },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };
    discordNotifierService = {
      enviarGeneral: jest.fn(),
      enviarAccionAdmin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FinesService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: DiscordNotifierService, useValue: discordNotifierService },
      ],
    }).compile();

    service = module.get<FinesService>(FinesService);
  });

  describe('destinatarios específicos', () => {
    it('genera exactamente una Donation MULTA por cada barco indicado', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
        { id: 'ship-2', userId: 'jugador-2' },
      ]);

      const result = await service.create(validInput);

      expect(tx.donation.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            shipId: 'ship-1',
            tipo: 'MULTA',
            estado: 'PENDIENTE',
          }),
          expect.objectContaining({
            shipId: 'ship-2',
            tipo: 'MULTA',
            estado: 'PENDIENTE',
          }),
        ],
      });
      expect(result.multasGeneradas).toBe(2);
    });

    it('no genera nada para barcos fuera de la selección', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
        { id: 'ship-2', userId: 'jugador-2' },
      ]);

      await service.create(validInput);

      expect(prisma.ship.findMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['ship-1', 'ship-2'] },
          user: { estado: 'APROBADO' },
        },
        select: { id: true, userId: true },
      });
    });

    it('rechaza si la lista de destinatarios está vacía', async () => {
      await expect(
        service.create({ ...validInput, shipIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza si algún barco destinatario no existe o no está aprobado', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
      ]);

      await expect(service.create(validInput)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('multa a todos', () => {
    it('genera una Donation MULTA por cada barco de un jugador APROBADO', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
        { id: 'ship-2', userId: 'jugador-2' },
        { id: 'ship-3', userId: 'jugador-3' },
      ]);

      const result = await service.create({
        ...validInput,
        paraTodos: true,
        shipIds: undefined,
      });

      expect(prisma.ship.findMany).toHaveBeenCalledWith({
        where: { user: { estado: 'APROBADO' } },
        select: { id: true, userId: true },
      });
      expect(result.multasGeneradas).toBe(3);
    });

    it('genera 2 multas para un jugador con 2 barcos, una por cada uno', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1a', userId: 'jugador-1' },
        { id: 'ship-1b', userId: 'jugador-1' },
      ]);

      await service.create({
        ...validInput,
        paraTodos: true,
        shipIds: undefined,
      });

      const shipIdsGenerados = (
        tx.donation.createMany.mock.calls[0][0].data as { shipId: string }[]
      ).map((donation) => donation.shipId);
      expect(shipIdsGenerados).toEqual(['ship-1a', 'ship-1b']);
    });
  });

  describe('notificaciones', () => {
    it('crea una notificación OBLIGACION_GENERADA para el dueño de cada barco destinatario', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
        { id: 'ship-2', userId: 'jugador-2' },
      ]);

      await service.create(validInput);

      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          userId: 'jugador-1',
          tipo: 'OBLIGACION_GENERADA',
        }),
        expect.objectContaining({
          userId: 'jugador-2',
          tipo: 'OBLIGACION_GENERADA',
        }),
      ]);
    });

    it('avisa por el canal general de Discord al generar multas', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', userId: 'jugador-1' },
        { id: 'ship-2', userId: 'jugador-2' },
      ]);

      await service.create(validInput);

      expect(discordNotifierService.enviarGeneral).toHaveBeenCalledWith(
        expect.stringContaining(validInput.motivo),
      );
    });
  });

  describe('validaciones', () => {
    it('rechaza si el monto no es mayor a 0', async () => {
      await expect(service.create({ ...validInput, monto: 0 })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza una moneda fuera de ORO/PERLAS', async () => {
      await expect(
        service.create({
          ...validInput,
          moneda: 'DOLARES' as unknown as typeof validInput.moneda,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el motivo está vacío', async () => {
      await expect(
        service.create({ ...validInput, motivo: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza una fecha límite en el pasado', async () => {
      await expect(
        service.create({ ...validInput, fechaLimite: fechaPasada }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza una fecha límite inválida', async () => {
      await expect(
        service.create({ ...validInput, fechaLimite: 'no-es-una-fecha' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
