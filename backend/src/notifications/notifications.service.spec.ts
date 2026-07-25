import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: {
    notification: {
      create: jest.Mock;
      createMany: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      notification: {
        create: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  describe('create', () => {
    it('crea una notificación con los datos indicados', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

      const result = await service.create({
        userId: 'user-1',
        tipo: 'INGRESO_APROBADO',
        mensaje: 'Tu ingreso al clan fue aprobado.',
      });

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          tipo: 'INGRESO_APROBADO',
          mensaje: 'Tu ingreso al clan fue aprobado.',
          referenciaId: undefined,
        },
      });
      expect(result.id).toBe('notif-1');
    });

    it('persiste referenciaId cuando se indica', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

      await service.create({
        userId: 'user-1',
        tipo: 'DONACION_APROBADA',
        mensaje: 'Tu donación fue aprobada.',
        referenciaId: 'donation-1',
      });

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          tipo: 'DONACION_APROBADA',
          mensaje: 'Tu donación fue aprobada.',
          referenciaId: 'donation-1',
        },
      });
    });
  });

  describe('createMany', () => {
    it('crea una notificación por cada input indicado', async () => {
      prisma.notification.createMany.mockResolvedValue({ count: 2 });

      await service.createMany([
        { userId: 'user-1', tipo: 'DISENO_DISPONIBLE', mensaje: 'Mensaje 1' },
        { userId: 'user-2', tipo: 'DISENO_DISPONIBLE', mensaje: 'Mensaje 1' },
      ]);

      expect(prisma.notification.createMany).toHaveBeenCalledWith({
        data: [
          {
            userId: 'user-1',
            tipo: 'DISENO_DISPONIBLE',
            mensaje: 'Mensaje 1',
            referenciaId: undefined,
          },
          {
            userId: 'user-2',
            tipo: 'DISENO_DISPONIBLE',
            mensaje: 'Mensaje 1',
            referenciaId: undefined,
          },
        ],
      });
    });

    it('no llama a prisma si la lista está vacía', async () => {
      const result = await service.createMany([]);

      expect(prisma.notification.createMany).not.toHaveBeenCalled();
      expect(result).toEqual({ count: 0 });
    });
  });

  describe('findMe', () => {
    it('filtra estrictamente por el userId indicado', async () => {
      prisma.notification.findMany.mockResolvedValue([]);

      await service.findMe('user-1');

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('con soloNoLeidas, filtra además por leida: false', async () => {
      prisma.notification.findMany.mockResolvedValue([]);

      await service.findMe('user-1', true);

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', leida: false },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('devuelve solo el subconjunto de no leídas cuando se filtra', async () => {
      prisma.notification.findMany.mockResolvedValue([
        { id: 'notif-1', leida: false },
      ]);

      const result = await service.findMe('user-1', true);

      expect(result).toEqual([{ id: 'notif-1', leida: false }]);
    });
  });

  describe('markAsRead', () => {
    it('marca la notificación como leída', async () => {
      prisma.notification.findUnique.mockResolvedValue({
        id: 'notif-1',
        userId: 'user-1',
        leida: false,
      });
      prisma.notification.update.mockResolvedValue({
        id: 'notif-1',
        leida: true,
      });

      const result = await service.markAsRead('notif-1', 'user-1');

      expect(prisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'notif-1' },
        data: { leida: true },
      });
      expect(result.leida).toBe(true);
    });

    it('lanza NotFoundException si la notificación no existe', async () => {
      prisma.notification.findUnique.mockResolvedValue(null);

      await expect(service.markAsRead('no-existe', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.notification.update).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si la notificación pertenece a otro usuario', async () => {
      prisma.notification.findUnique.mockResolvedValue({
        id: 'notif-1',
        userId: 'otro-user',
        leida: false,
      });

      await expect(service.markAsRead('notif-1', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.notification.update).not.toHaveBeenCalled();
    });

    it('marcar como leída una notificación ya leída no la vuelve a contar (queda en leida: true)', async () => {
      prisma.notification.findUnique.mockResolvedValue({
        id: 'notif-1',
        userId: 'user-1',
        leida: true,
      });
      prisma.notification.update.mockResolvedValue({
        id: 'notif-1',
        leida: true,
      });

      const result = await service.markAsRead('notif-1', 'user-1');

      expect(result.leida).toBe(true);
    });
  });

  describe('markAllAsRead', () => {
    it('marca como leídas únicamente las no leídas del usuario indicado', async () => {
      prisma.notification.updateMany.mockResolvedValue({ count: 3 });

      const result = await service.markAllAsRead('user-1');

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', leida: false },
        data: { leida: true },
      });
      expect(result.count).toBe(3);
    });

    it('no toca notificaciones de otros usuarios ni las ya leídas (delegado al filtro where)', async () => {
      prisma.notification.updateMany.mockResolvedValue({ count: 0 });

      await service.markAllAsRead('user-sin-pendientes');

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-sin-pendientes', leida: false },
        data: { leida: true },
      });
    });
  });
});
