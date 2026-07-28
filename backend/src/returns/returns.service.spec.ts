import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import type { CreateReturnInput } from './returns.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ReturnsService', () => {
  let service: ReturnsService;
  let prisma: {
    ship: { findUnique: jest.Mock; findMany: jest.Mock };
    retorno: { create: jest.Mock; groupBy: jest.Mock };
    donation: { groupBy: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      ship: { findUnique: jest.fn(), findMany: jest.fn() },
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
      shipId: 'ship-1',
      monto: 40,
      moneda: 'ORO',
    };

    it('crea el retorno con los datos indicados', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.retorno.create.mockResolvedValue({
        id: 'retorno-1',
        ...validInput,
      });

      const result = await service.create(validInput);

      expect(prisma.retorno.create).toHaveBeenCalledWith({
        data: { shipId: 'ship-1', monto: 40, moneda: 'ORO' },
      });
      expect(result.id).toBe('retorno-1');
    });

    it('rechaza si falta el shipId', async () => {
      await expect(
        service.create({ ...validInput, shipId: '' }),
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

    it('rechaza si el barco destinatario no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(service.create(validInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.retorno.create).not.toHaveBeenCalled();
    });
  });

  describe('findSummary', () => {
    it('devuelve lista vacía si no hay barcos declarados', async () => {
      prisma.ship.findMany.mockResolvedValue([]);
      prisma.donation.groupBy.mockResolvedValue([]);
      prisma.retorno.groupBy.mockResolvedValue([]);

      const result = await service.findSummary();

      expect(result).toEqual([]);
    });

    it('calcula donado/retornado por moneda para cada barco', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', nombre: 'El Halcón', userId: 'user-1' },
        { id: 'ship-2', nombre: 'La Perla Negra', userId: 'user-2' },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 80 } },
        { shipId: 'ship-1', moneda: 'PERLAS', _sum: { monto: 20 } },
      ]);
      prisma.retorno.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 40 } },
      ]);

      const result = await service.findSummary();

      expect(prisma.donation.groupBy).toHaveBeenCalledWith({
        by: ['shipId', 'moneda'],
        where: { estado: 'APROBADA' },
        _sum: { monto: true },
      });
      expect(prisma.retorno.groupBy).toHaveBeenCalledWith({
        by: ['shipId', 'moneda'],
        _sum: { monto: true },
      });
      expect(result).toEqual([
        {
          shipId: 'ship-1',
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
          shipId: 'ship-2',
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
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', nombre: 'El Halcón', userId: 'user-1' },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 100 } },
      ]);
      prisma.retorno.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 30 } },
      ]);

      const result = await service.findSummary();

      expect(result[0].restanteOro).toBe(70);
      expect(result[0].restantePerlas).toBe(0);
    });

    it('un jugador con 2 barcos distintos aparece como 2 filas separadas, cada una con su propio restante', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', nombre: 'El Halcón', userId: 'user-1' },
        { id: 'ship-2', nombre: 'La Perla Negra', userId: 'user-1' },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 50 } },
        { shipId: 'ship-2', moneda: 'ORO', _sum: { monto: 30 } },
      ]);
      prisma.retorno.groupBy.mockResolvedValue([
        { shipId: 'ship-2', moneda: 'ORO', _sum: { monto: 10 } },
      ]);

      const result = await service.findSummary();

      expect(result).toEqual([
        expect.objectContaining({
          shipId: 'ship-1',
          barco: 'El Halcón',
          donadoOro: 50,
          retornadoOro: 0,
          restanteOro: 50,
        }),
        expect.objectContaining({
          shipId: 'ship-2',
          barco: 'La Perla Negra',
          donadoOro: 30,
          retornadoOro: 10,
          restanteOro: 20,
        }),
      ]);
    });
  });
});
