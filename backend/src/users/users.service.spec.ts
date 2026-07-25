import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: { findMany: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('findPending', () => {
    it('consulta solo usuarios en estado PENDIENTE', async () => {
      prisma.user.findMany.mockResolvedValue([]);

      await service.findPending();

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { estado: 'PENDIENTE' },
        orderBy: { createdAt: 'asc' },
      });
    });
  });

  describe('approve', () => {
    it('cambia el estado a APROBADO', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'APROBADO',
      });

      const result = await service.approve('user-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { estado: 'APROBADO' },
      });
      expect(result.estado).toBe('APROBADO');
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.approve('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('crea una notificación INGRESO_APROBADO para el usuario', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'APROBADO',
      });

      await service.approve('user-1');

      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          tipo: 'INGRESO_APROBADO',
        }),
      );
    });
  });

  describe('reject', () => {
    it('cambia el estado a RECHAZADO', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'RECHAZADO',
      });

      const result = await service.reject('user-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { estado: 'RECHAZADO' },
      });
      expect(result.estado).toBe('RECHAZADO');
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.reject('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('crea una notificación INGRESO_RECHAZADO para el usuario', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'RECHAZADO',
      });

      await service.reject('user-1');

      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          tipo: 'INGRESO_RECHAZADO',
        }),
      );
    });
  });

  describe('deactivate', () => {
    it('cambia el estado a DESACTIVADO', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'DESACTIVADO',
      });

      const result = await service.deactivate('user-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { estado: 'DESACTIVADO' },
      });
      expect(result.estado).toBe('DESACTIVADO');
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.deactivate('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });

  describe('activate', () => {
    it('cambia el estado de DESACTIVADO a APROBADO, restaurando el acceso', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        estado: 'DESACTIVADO',
      });
      prisma.user.update.mockResolvedValue({
        id: 'user-1',
        estado: 'APROBADO',
      });

      const result = await service.activate('user-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { estado: 'APROBADO' },
      });
      expect(result.estado).toBe('APROBADO');
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.activate('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });
});
