import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: { findMany: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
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
  });
});
