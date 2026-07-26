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
    it('marca a los barcos indicados como ganadores', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1' },
        { id: 'barco-2', userId: 'jugador-2' },
      ]);
      prisma.designWinner.createMany.mockResolvedValue({ count: 2 });

      const result = await service.markWinners('design-1', {
        shipIds: ['barco-1', 'barco-2'],
      });

      expect(prisma.designWinner.createMany).toHaveBeenCalledWith({
        data: [
          { designId: 'design-1', shipId: 'barco-1' },
          { designId: 'design-1', shipId: 'barco-2' },
        ],
        skipDuplicates: true,
      });
      expect(result.ganadoresMarcados).toBe(2);
    });

    it('rechaza si la lista de shipIds está vacía', async () => {
      await expect(
        service.markWinners('design-1', { shipIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.design.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.markWinners('no-existe', { shipIds: ['barco-1'] }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.designWinner.createMany).not.toHaveBeenCalled();
    });

    it('rechaza si algún barco indicado no existe o no pertenece a un jugador aprobado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1' },
      ]);

      await expect(
        service.markWinners('design-1', {
          shipIds: ['barco-1', 'barco-2'],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designWinner.createMany).not.toHaveBeenCalled();
    });
  });

  describe('findPending', () => {
    it('devuelve una fila por barco, sin agrupar por jugador', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        { shipId: 'barco-3' },
      ]);
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1', nivelMapa: 30, nombre: 'Barco Uno' },
        { id: 'barco-2', userId: 'jugador-1', nivelMapa: 40, nombre: 'Barco Dos' },
        { id: 'barco-3', userId: 'jugador-2', nivelMapa: 25, nombre: 'Barco Tres' },
      ]);

      const result = await service.findPending('design-1');

      expect(result).toEqual([
        { shipId: 'barco-2', userId: 'jugador-1', nombreBarco: 'Barco Dos', nivelMapa: 40 },
        { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno', nivelMapa: 30 },
      ]);
    });

    it('un jugador con 2 barcos y uno ya ganador sigue apareciendo con su otro barco', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        { shipId: 'barco-1' },
      ]);
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1', nivelMapa: 30, nombre: 'Barco Uno' },
        { id: 'barco-2', userId: 'jugador-1', nivelMapa: 5, nombre: 'Barco Dos' },
      ]);

      const result = await service.findPending('design-1');

      expect(result).toEqual([
        { shipId: 'barco-2', userId: 'jugador-1', nombreBarco: 'Barco Dos', nivelMapa: 5 },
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
    it('devuelve los barcos que ya ganaron, con su nombre y el jugador dueño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinner.findMany.mockResolvedValue([
        {
          shipId: 'barco-1',
          ship: { userId: 'jugador-1', nombre: 'Barco Uno' },
        },
        {
          shipId: 'barco-2',
          ship: { userId: 'jugador-1', nombre: 'Barco Dos' },
        },
      ]);

      const result = await service.findWinners('design-1');

      expect(prisma.designWinner.findMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
        include: { ship: true },
      });
      expect(result).toEqual([
        { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
        { shipId: 'barco-2', userId: 'jugador-1', nombreBarco: 'Barco Dos' },
      ]);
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
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1' },
        { id: 'barco-2', userId: 'jugador-2' },
      ]);

      const result = await service.setQueue('design-1', {
        shipIds: ['barco-1', 'barco-2'],
      });

      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
      });
      expect(prisma.designQueueEntry.createMany).toHaveBeenCalledWith({
        data: [
          { designId: 'design-1', shipId: 'barco-1', orden: 0 },
          { designId: 'design-1', shipId: 'barco-2', orden: 1 },
        ],
      });
      expect(result.enCola).toBe(2);
    });

    it('permite armar la cola con 2 barcos del mismo jugador', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1' },
        { id: 'barco-2', userId: 'jugador-1' },
      ]);

      const result = await service.setQueue('design-1', {
        shipIds: ['barco-1', 'barco-2'],
      });

      expect(result.enCola).toBe(2);
    });

    it('rechaza si la lista de shipIds está vacía', async () => {
      await expect(
        service.setQueue('design-1', { shipIds: [] }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.design.findUnique).not.toHaveBeenCalled();
    });

    it('rechaza si algún barco indicado no existe o no pertenece a un jugador aprobado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findMany.mockResolvedValue([
        { id: 'barco-1', userId: 'jugador-1' },
      ]);

      await expect(
        service.setQueue('design-1', {
          shipIds: ['barco-1', 'barco-2'],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designQueueEntry.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('findQueue', () => {
    it('devuelve la cola ordenada, excluyendo barcos que ya ganaron', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findMany.mockResolvedValue([
        { shipId: 'barco-1', ship: { userId: 'jugador-1', nombre: 'Barco Uno' } },
        { shipId: 'barco-2', ship: { userId: 'jugador-2', nombre: 'Barco Dos' } },
      ]);
      prisma.designWinner.findMany.mockResolvedValue([{ shipId: 'barco-2' }]);

      const result = await service.findQueue('design-1');

      expect(result).toEqual([
        { shipId: 'barco-1', userId: 'jugador-1', nombreBarco: 'Barco Uno' },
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
        shipId: 'barco-1',
        orden: 0,
        ship: { userId: 'jugador-1' },
      });

      const result = await service.resolveTurn('design-1', { gano: true });

      expect(prisma.designWinner.createMany).toHaveBeenCalledWith({
        data: [{ designId: 'design-1', shipId: 'barco-1' }],
        skipDuplicates: true,
      });
      expect(prisma.designQueueEntry.delete).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
      });
      expect(result).toEqual({
        shipId: 'barco-1',
        userId: 'jugador-1',
        gano: true,
      });
    });

    it('con gano false, manda la entrada al final de la cola', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designQueueEntry.findFirst
        .mockResolvedValueOnce({
          id: 'entry-1',
          designId: 'design-1',
          shipId: 'barco-1',
          orden: 0,
          ship: { userId: 'jugador-1' },
        })
        .mockResolvedValueOnce({
          id: 'entry-3',
          designId: 'design-1',
          shipId: 'barco-3',
          orden: 2,
        });

      const result = await service.resolveTurn('design-1', { gano: false });

      expect(prisma.designQueueEntry.update).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
        data: { orden: 3 },
      });
      expect(result).toEqual({
        shipId: 'barco-1',
        userId: 'jugador-1',
        gano: false,
      });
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
    it('borra solo la entrada del barco indicado', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });

      await service.removeFromQueue('design-1', 'barco-1');

      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', shipId: 'barco-1' },
      });
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.removeFromQueue('no-existe', 'barco-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
