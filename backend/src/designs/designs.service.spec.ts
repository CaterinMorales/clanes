import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DesignsService } from './designs.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DesignsService', () => {
  let service: DesignsService;
  let prisma: {
    design: { findUnique: jest.Mock };
    designWinner: { createMany: jest.Mock; findMany: jest.Mock };
    user: { findMany: jest.Mock };
    ship: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      design: { findUnique: jest.fn() },
      designWinner: { createMany: jest.fn(), findMany: jest.fn() },
      user: { findMany: jest.fn() },
      ship: { findMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [DesignsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<DesignsService>(DesignsService);
  });

  describe('markWinners', () => {
    it('marca a los jugadores indicados como ganadores', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
      ]);
      prisma.designWinner.createMany.mockResolvedValue({ count: 2 });

      const result = await service.markWinners('design-1', {
        userIds: ['jugador-1', 'jugador-2'],
      });

      expect(prisma.designWinner.createMany).toHaveBeenCalledWith({
        data: [
          { designId: 'design-1', userId: 'jugador-1' },
          { designId: 'design-1', userId: 'jugador-2' },
        ],
        skipDuplicates: true,
      });
      expect(result.ganadoresMarcados).toBe(2);
    });

    it('rechaza si la lista de userIds está vacía', async () => {
      await expect(
        service.markWinners('design-1', { userIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.design.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.markWinners('no-existe', { userIds: ['jugador-1'] }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.designWinner.createMany).not.toHaveBeenCalled();
    });

    it('rechaza si algún jugador indicado no existe o no está aprobado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.user.findMany.mockResolvedValue([{ id: 'jugador-1' }]);

      await expect(
        service.markWinners('design-1', {
          userIds: ['jugador-1', 'jugador-2'],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designWinner.createMany).not.toHaveBeenCalled();
    });
  });

  describe('findPending', () => {
    it('excluye ganadores y ordena por nivel de mapa descendente', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        { userId: 'jugador-1' },
        { userId: 'jugador-2' },
      ]);
      prisma.ship.findMany.mockResolvedValue([
        { userId: 'jugador-1', nivelMapa: 30, nombre: 'Barco Uno' },
        { userId: 'jugador-2', nivelMapa: 25, nombre: 'Barco Dos' },
        { userId: 'jugador-3', nivelMapa: 10, nombre: 'Barco Tres' },
        { userId: 'jugador-4', nivelMapa: 40, nombre: 'Barco Cuatro' },
        { userId: 'jugador-5', nivelMapa: 20, nombre: 'Barco Cinco' },
      ]);

      const result = await service.findPending('design-1');

      expect(result).toEqual([
        { userId: 'jugador-4', nombreBarco: 'Barco Cuatro', nivelMapa: 40 },
        { userId: 'jugador-5', nombreBarco: 'Barco Cinco', nivelMapa: 20 },
        { userId: 'jugador-3', nombreBarco: 'Barco Tres', nivelMapa: 10 },
      ]);
    });

    it('evalúa a cada jugador por el nivel más alto entre sus barcos', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([]);
      prisma.ship.findMany.mockResolvedValue([
        { userId: 'jugador-1', nivelMapa: 5, nombre: 'Barco Chico' },
        { userId: 'jugador-1', nivelMapa: 20, nombre: 'Barco Grande' },
      ]);

      const result = await service.findPending('design-1');

      expect(result).toEqual([
        { userId: 'jugador-1', nombreBarco: 'Barco Grande', nivelMapa: 20 },
      ]);
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(service.findPending('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findWinners', () => {
    it('devuelve los jugadores que ya ganaron, con el nombre de su primer barco', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        {
          userId: 'jugador-1',
          user: { ships: [{ nombre: 'Barco Uno' }] },
        },
        {
          userId: 'jugador-2',
          user: { ships: [{ nombre: 'Barco Dos' }] },
        },
      ]);

      const result = await service.findWinners('design-1');

      expect(prisma.designWinner.findMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
        include: {
          user: {
            select: {
              ships: {
                orderBy: { createdAt: 'asc' },
                take: 1,
                select: { nombre: true },
              },
            },
          },
        },
      });
      expect(result).toEqual([
        { userId: 'jugador-1', nombreBarco: 'Barco Uno' },
        { userId: 'jugador-2', nombreBarco: 'Barco Dos' },
      ]);
    });

    it('devuelve "—" si el ganador no tiene barcos declarados', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        { userId: 'jugador-1', user: { ships: [] } },
      ]);

      const result = await service.findWinners('design-1');

      expect(result).toEqual([{ userId: 'jugador-1', nombreBarco: '—' }]);
    });

    it('devuelve lista vacía si todavía nadie ganó', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([]);

      const result = await service.findWinners('design-1');

      expect(result).toEqual([]);
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(service.findWinners('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.designWinner.findMany).not.toHaveBeenCalled();
    });
  });
});
