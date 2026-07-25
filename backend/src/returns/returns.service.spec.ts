import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import type { CreateReturnInput } from './returns.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ReturnsService', () => {
  let service: ReturnsService;
  let prisma: {
    user: { findUnique: jest.Mock; findMany: jest.Mock };
    retorno: { create: jest.Mock; groupBy: jest.Mock };
    donation: { groupBy: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn(), findMany: jest.fn() },
      retorno: { create: jest.fn(), groupBy: jest.fn() },
      donation: { groupBy: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReturnsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ReturnsService>(ReturnsService);
  });

  describe('create', () => {
    const validInput: CreateReturnInput = {
      userId: 'user-1',
      monto: 40,
      moneda: 'ORO',
    };

    it('crea el retorno con los datos indicados', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.retorno.create.mockResolvedValue({
        id: 'retorno-1',
        ...validInput,
      });

      const result = await service.create(validInput);

      expect(prisma.retorno.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', monto: 40, moneda: 'ORO' },
      });
      expect(result.id).toBe('retorno-1');
    });

    it('rechaza si falta el userId', async () => {
      await expect(
        service.create({ ...validInput, userId: '' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.retorno.create).not.toHaveBeenCalled();
    });

    it('rechaza si el monto no es mayor a 0', async () => {
      await expect(service.create({ ...validInput, monto: 0 })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.retorno.create).not.toHaveBeenCalled();
    });

    it('rechaza una moneda fuera de ORO/PERLAS', async () => {
      await expect(
        service.create({
          ...validInput,
          moneda: 'DOLARES' as unknown as typeof validInput.moneda,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el jugador destinatario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create(validInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.retorno.create).not.toHaveBeenCalled();
    });
  });

  describe('findSummary', () => {
    it('devuelve lista vacía si no hay jugadores con barcos declarados', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      prisma.donation.groupBy.mockResolvedValue([]);
      prisma.retorno.groupBy.mockResolvedValue([]);

      const result = await service.findSummary();

      expect(result).toEqual([]);
    });

    it('calcula donado/retornado por moneda para cada jugador', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'user-1', ships: [{ nombre: 'El Halcón' }] },
        { id: 'user-2', ships: [{ nombre: 'La Perla Negra' }] },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { userId: 'user-1', moneda: 'ORO', _sum: { monto: 80 } },
        { userId: 'user-1', moneda: 'PERLAS', _sum: { monto: 20 } },
      ]);
      prisma.retorno.groupBy.mockResolvedValue([
        { userId: 'user-1', moneda: 'ORO', _sum: { monto: 40 } },
      ]);

      const result = await service.findSummary();

      expect(prisma.donation.groupBy).toHaveBeenCalledWith({
        by: ['userId', 'moneda'],
        where: { estado: 'APROBADA' },
        _sum: { monto: true },
      });
      expect(prisma.retorno.groupBy).toHaveBeenCalledWith({
        by: ['userId', 'moneda'],
        _sum: { monto: true },
      });
      expect(result).toEqual([
        {
          userId: 'user-1',
          barco: 'El Halcón',
          donadoOro: 80,
          donadoPerlas: 20,
          retornadoOro: 40,
          retornadoPerlas: 0,
          restanteOro: 40,
          restantePerlas: 20,
        },
        {
          userId: 'user-2',
          barco: 'La Perla Negra',
          donadoOro: 0,
          donadoPerlas: 0,
          retornadoOro: 0,
          retornadoPerlas: 0,
          restanteOro: 0,
          restantePerlas: 0,
        },
      ]);
    });

    it('calcula el restante como donado menos retornado, por moneda', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'user-1', ships: [{ nombre: 'El Halcón' }] },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { userId: 'user-1', moneda: 'ORO', _sum: { monto: 100 } },
      ]);
      prisma.retorno.groupBy.mockResolvedValue([
        { userId: 'user-1', moneda: 'ORO', _sum: { monto: 30 } },
      ]);

      const result = await service.findSummary();

      expect(result[0].restanteOro).toBe(70);
      expect(result[0].restantePerlas).toBe(0);
    });
  });
});
