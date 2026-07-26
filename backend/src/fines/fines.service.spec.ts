import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { FinesService } from './fines.service';
import type { CreateFineInput } from './fines.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('FinesService', () => {
  let service: FinesService;
  let prisma: {
    user: { findMany: jest.Mock };
    ship: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let tx: {
    donation: { createMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };

  const fechaFutura = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();
  const fechaPasada = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();

  const validInput: CreateFineInput = {
    monto: 20,
    moneda: 'ORO',
    motivo: 'Incumplimiento de norma del clan',
    fechaLimite: fechaFutura,
    paraTodos: false,
    userIds: ['jugador-1', 'jugador-2'],
  };

  beforeEach(async () => {
    tx = {
      donation: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };

    prisma = {
      user: { findMany: jest.fn() },
      ship: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'ship-1', userId: 'jugador-1' },
          { id: 'ship-2', userId: 'jugador-2' },
          { id: 'ship-3', userId: 'jugador-3' },
        ]),
      },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FinesService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<FinesService>(FinesService);
  });

  describe('destinatarios específicos', () => {
    it('genera exactamente una Donation MULTA por cada destinatario indicado', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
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

    it('no genera nada para jugadores fuera de la selección', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
      ]);

      await service.create(validInput);

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { id: { in: ['jugador-1', 'jugador-2'] }, estado: 'APROBADO' },
        select: { id: true },
      });
    });

    it('rechaza si la lista de destinatarios está vacía', async () => {
      await expect(
        service.create({ ...validInput, userIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza si algún destinatario no existe o no está aprobado', async () => {
      prisma.user.findMany.mockResolvedValue([{ id: 'jugador-1' }]);

      await expect(service.create(validInput)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('multa a todos', () => {
    it('genera una Donation MULTA por cada jugador APROBADO', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
        { id: 'jugador-3' },
      ]);

      const result = await service.create({
        ...validInput,
        paraTodos: true,
        userIds: undefined,
      });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { estado: 'APROBADO' },
        select: { id: true },
      });
      expect(result.multasGeneradas).toBe(3);
    });
  });

  describe('notificaciones', () => {
    it('crea una notificación OBLIGACION_GENERADA para cada destinatario', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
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
