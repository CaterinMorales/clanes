import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DesignsService } from './designs.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DesignsService', () => {
  let service: DesignsService;
  let prisma: {
    design: { findUnique: jest.Mock; update: jest.Mock; delete: jest.Mock };
    designWinner: {
      createMany: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      deleteMany: jest.Mock;
    };
    designQueueEntry: {
      deleteMany: jest.Mock;
      createMany: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      upsert: jest.Mock;
    };
    designWinClaim: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      deleteMany: jest.Mock;
    };
    ship: { findMany: jest.Mock; findUnique: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      design: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
      designWinner: {
        createMany: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        deleteMany: jest.fn(),
      },
      designQueueEntry: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        upsert: jest.fn(),
      },
      designWinClaim: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      ship: { findMany: jest.fn(), findUnique: jest.fn() },
      $transaction: jest.fn((operations: unknown[]) =>
        Promise.all(operations),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [DesignsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<DesignsService>(DesignsService);
  });

  const admin = { id: 'admin-1', rol: 'ADMIN' };
  const jugador1 = { id: 'jugador-1', rol: 'JUGADOR' };
  const jugador2 = { id: 'jugador-2', rol: 'JUGADOR' };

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
    it('un admin puede borrar la entrada de cualquier barco', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });

      await service.removeFromQueue('design-1', 'barco-1', admin);

      expect(prisma.ship.findUnique).not.toHaveBeenCalled();
      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', shipId: 'barco-1' },
      });
    });

    it('un jugador puede sacar su propio barco de la cola', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });

      await service.removeFromQueue('design-1', 'barco-1', jugador1);

      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', shipId: 'barco-1' },
      });
    });

    it('un jugador no puede sacar el barco de otro jugador', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });

      await expect(
        service.removeFromQueue('design-1', 'barco-1', jugador2),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.designQueueEntry.deleteMany).not.toHaveBeenCalled();
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.removeFromQueue('no-existe', 'barco-1', admin),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('joinQueue', () => {
    it('agrega el barco al final de la cola', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });
      prisma.designWinner.findUnique.mockResolvedValue(null);
      prisma.designQueueEntry.findFirst.mockResolvedValue({ orden: 2 });

      await service.joinQueue('design-1', jugador1, { shipId: 'barco-1' });

      expect(prisma.designQueueEntry.upsert).toHaveBeenCalledWith({
        where: { designId_shipId: { designId: 'design-1', shipId: 'barco-1' } },
        update: {},
        create: { designId: 'design-1', shipId: 'barco-1', orden: 3 },
      });
    });

    it('rechaza barcos que no pertenecen al usuario', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });

      await expect(
        service.joinQueue('design-1', jugador2, { shipId: 'barco-1' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.designQueueEntry.upsert).not.toHaveBeenCalled();
    });

    it('rechaza si el barco ya ganó el diseño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });
      prisma.designWinner.findUnique.mockResolvedValue({ id: 'winner-1' });

      await expect(
        service.joinQueue('design-1', jugador1, { shipId: 'barco-1' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designQueueEntry.upsert).not.toHaveBeenCalled();
    });
  });

  describe('createWinClaim', () => {
    it('crea el reclamo en estado PENDIENTE', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });
      prisma.designWinner.findUnique.mockResolvedValue(null);
      prisma.designWinClaim.findFirst.mockResolvedValue(null);
      prisma.designWinClaim.create.mockResolvedValue({
        id: 'claim-1',
        designId: 'design-1',
        shipId: 'barco-1',
        estado: 'PENDIENTE',
      });

      const result = await service.createWinClaim('design-1', jugador1, {
        shipId: 'barco-1',
      });

      expect(prisma.designWinClaim.create).toHaveBeenCalledWith({
        data: { designId: 'design-1', shipId: 'barco-1' },
      });
      expect(result.estado).toBe('PENDIENTE');
    });

    it('rechaza si el barco no pertenece al usuario', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });

      await expect(
        service.createWinClaim('design-1', jugador2, { shipId: 'barco-1' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rechaza si el barco ya ganó el diseño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });
      prisma.designWinner.findUnique.mockResolvedValue({ id: 'winner-1' });

      await expect(
        service.createWinClaim('design-1', jugador1, { shipId: 'barco-1' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designWinClaim.create).not.toHaveBeenCalled();
    });

    it('rechaza si ya hay un reclamo PENDIENTE para ese barco y diseño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.ship.findUnique.mockResolvedValue({
        id: 'barco-1',
        userId: 'jugador-1',
      });
      prisma.designWinner.findUnique.mockResolvedValue(null);
      prisma.designWinClaim.findFirst.mockResolvedValue({ id: 'claim-1' });

      await expect(
        service.createWinClaim('design-1', jugador1, { shipId: 'barco-1' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designWinClaim.create).not.toHaveBeenCalled();
    });
  });

  describe('findWinClaims', () => {
    it('devuelve los reclamos pendientes con el nombre del barco', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findMany.mockResolvedValue([
        {
          id: 'claim-1',
          shipId: 'barco-1',
          ship: { userId: 'jugador-1', nombre: 'Barco Uno' },
        },
      ]);

      const result = await service.findWinClaims('design-1');

      expect(prisma.designWinClaim.findMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', estado: 'PENDIENTE' },
        include: { ship: true },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual([
        {
          claimId: 'claim-1',
          shipId: 'barco-1',
          userId: 'jugador-1',
          nombreBarco: 'Barco Uno',
        },
      ]);
    });
  });

  describe('resolveWinClaim', () => {
    it('con aprobar true, crea el DesignWinner, limpia la cola y marca el reclamo APROBADA', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findUnique.mockResolvedValue({
        id: 'claim-1',
        designId: 'design-1',
        shipId: 'barco-1',
        estado: 'PENDIENTE',
      });

      const result = await service.resolveWinClaim('design-1', 'claim-1', {
        aprobar: true,
      });

      expect(prisma.designWinner.createMany).toHaveBeenCalledWith({
        data: [{ designId: 'design-1', shipId: 'barco-1' }],
        skipDuplicates: true,
      });
      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1', shipId: 'barco-1' },
      });
      expect(prisma.designWinClaim.update).toHaveBeenCalledWith({
        where: { id: 'claim-1' },
        data: { estado: 'APROBADA' },
      });
      expect(result).toEqual({ estado: 'APROBADA' });
    });

    it('con aprobar false, exige motivoRechazo y marca el reclamo RECHAZADA', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findUnique.mockResolvedValue({
        id: 'claim-1',
        designId: 'design-1',
        shipId: 'barco-1',
        estado: 'PENDIENTE',
      });

      const result = await service.resolveWinClaim('design-1', 'claim-1', {
        aprobar: false,
        motivoRechazo: 'No hay evidencia suficiente.',
      });

      expect(prisma.designWinClaim.update).toHaveBeenCalledWith({
        where: { id: 'claim-1' },
        data: { estado: 'RECHAZADA', motivoRechazo: 'No hay evidencia suficiente.' },
      });
      expect(result).toEqual({ estado: 'RECHAZADA' });
      expect(prisma.designWinner.createMany).not.toHaveBeenCalled();
    });

    it('rechaza si aprobar es false y no se indica motivoRechazo', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findUnique.mockResolvedValue({
        id: 'claim-1',
        designId: 'design-1',
        shipId: 'barco-1',
        estado: 'PENDIENTE',
      });

      await expect(
        service.resolveWinClaim('design-1', 'claim-1', { aprobar: false }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.designWinClaim.update).not.toHaveBeenCalled();
    });

    it('rechaza si el reclamo no existe o no pertenece al diseño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findUnique.mockResolvedValue(null);

      await expect(
        service.resolveWinClaim('design-1', 'no-existe', { aprobar: true }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rechaza si el reclamo ya fue resuelto', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.designWinClaim.findUnique.mockResolvedValue({
        id: 'claim-1',
        designId: 'design-1',
        shipId: 'barco-1',
        estado: 'APROBADA',
      });

      await expect(
        service.resolveWinClaim('design-1', 'claim-1', { aprobar: true }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('actualiza nombre e imagen del diseño', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });
      prisma.design.update.mockResolvedValue({
        id: 'design-1',
        nombre: 'Nuevo nombre',
        imagenUrl: 'https://cloudinary.example/nueva.png',
      });

      const result = await service.update('design-1', {
        nombre: 'Nuevo nombre',
        imagenUrl: 'https://cloudinary.example/nueva.png',
      });

      expect(prisma.design.update).toHaveBeenCalledWith({
        where: { id: 'design-1' },
        data: {
          nombre: 'Nuevo nombre',
          imagenUrl: 'https://cloudinary.example/nueva.png',
        },
      });
      expect(result.nombre).toBe('Nuevo nombre');
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { nombre: 'X' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.design.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('borra el diseño y sus filas de DesignWinner/DesignQueueEntry/DesignWinClaim asociadas', async () => {
      prisma.design.findUnique.mockResolvedValue({ id: 'design-1' });

      await service.remove('design-1');

      expect(prisma.designWinner.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
      });
      expect(prisma.designQueueEntry.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
      });
      expect(prisma.designWinClaim.deleteMany).toHaveBeenCalledWith({
        where: { designId: 'design-1' },
      });
      expect(prisma.design.delete).toHaveBeenCalledWith({
        where: { id: 'design-1' },
      });
    });

    it('rechaza si el diseño no existe', async () => {
      prisma.design.findUnique.mockResolvedValue(null);

      await expect(service.remove('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.design.delete).not.toHaveBeenCalled();
    });
  });
});
