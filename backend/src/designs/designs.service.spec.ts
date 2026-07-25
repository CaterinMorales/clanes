import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DesignsService } from './designs.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DesignsService', () => {
  let service: DesignsService;
  let prisma: {
    design: { findUnique: jest.Mock };
    designWinner: { createMany: jest.Mock; findMany: jest.Mock };
    designQueueEntry: {
      deleteMany: jest.Mock;
      createMany: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    user: { findMany: jest.Mock };
    ship: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      design: { findUnique: jest.fn() },
      designWinner: { createMany: jest.fn(), findMany: jest.fn() },
      designQueueEntry: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      user: { findMany: jest.fn() },
      ship: { findMany: jest.fn() },
      $transaction: jest.fn((operations: unknown[]) =>
        Promise.all(operations),
      ),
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

  describe('setQueue', () => {
    it('reemplaza la cola existente y respeta el orden recibido', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
      ]);

      const result = await service.setQueue('design-1', {
        userIds: ['jugador-1', 'jugador-2'],
      });

      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
      });
      expect(prisma.designQueueEntry.createMany).toHaveBeenCalledWith({
        data: [
          { designId: 'design-1', userId: 'jugador-1', orden: 0 },
          { designId: 'design-1', userId: 'jugador-2', orden: 1 },
        ],
      });
      expect(result.enCola).toBe(2);
    });

    it('rechaza si la lista de userIds está vacía', async () => {
      await expect(
        service.setQueue('design-1', { userIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.design.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza si algún jugador indicado no existe o no está aprobado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.user.findMany.mockResolvedValue([{ id: 'jugador-1' }]);

      await expect(
        service.setQueue('design-1', {
          userIds: ['jugador-1', 'jugador-2'],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designQueueEntry.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('findQueue', () => {
    it('devuelve la cola ordenada, excluyendo a quienes ya ganaron', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findMany.mockResolvedValue([
        { userId: 'jugador-1', user: { ships: [{ nombre: 'Barco Uno' }] } },
        { userId: 'jugador-2', user: { ships: [{ nombre: 'Barco Dos' }] } },
      ]);
      prisma.designWinner.findMany.mockResolvedValue([
        { userId: 'jugador-2' },
      ]);

      const result = await service.findQueue('design-1');

      expect(result).toEqual([
        { userId: 'jugador-1', nombreBarco: 'Barco Uno' },
      ]);
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(service.findQueue('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('resolveTurn', () => {
    it('con gano true, crea el DesignWinner y borra la entrada de cola', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findFirst.mockResolvedValue({
        id: 'entry-1',
        designId: 'design-1',
        userId: 'jugador-1',
        orden: 0,
      });

      const result = await service.resolveTurn('design-1', { gano: true });

      expect(prisma.designWinner.createMany).toHaveBeenCalledWith({
        data: [{ designId: 'design-1', userId: 'jugador-1' }],
        skipDuplicates: true,
      });
      expect(prisma.designQueueEntry.delete).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
      });
      expect(result).toEqual({ userId: 'jugador-1', gano: true });
    });

    it('con gano false, manda la entrada al final de la cola', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findFirst
        .mockResolvedValueOnce({
          id: 'entry-1',
          designId: 'design-1',
          userId: 'jugador-1',
          orden: 0,
        })
        .mockResolvedValueOnce({
          id: 'entry-3',
          designId: 'design-1',
          userId: 'jugador-3',
          orden: 2,
        });

      const result = await service.resolveTurn('design-1', { gano: false });

      expect(prisma.designQueueEntry.update).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
        data: { orden: 3 },
      });
      expect(result).toEqual({ userId: 'jugador-1', gano: false });
    });

    it('rechaza si la cola está vacía', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findFirst.mockResolvedValue(null);

      await expect(
        service.resolveTurn('design-1', { gano: true }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeFromQueue', () => {
    it('borra solo la entrada del jugador indicado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });

      await service.removeFromQueue('design-1', 'jugador-1');

      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', userId: 'jugador-1' },
      });
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.removeFromQueue('no-existe', 'jugador-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
