import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AnnouncementsService } from './announcements.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AnnouncementsService', () => {
  let service: AnnouncementsService;
  let prisma: {
    announcement: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      announcement: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AnnouncementsService>(AnnouncementsService);
  });

  describe('findAll', () => {
    it('devuelve el listado ordenado por fecha de creación descendente', async () => {
      prisma.announcement.findMany.mockResolvedValue([]);

      await service.findAll();

      expect(prisma.announcement.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('create', () => {
    const validInput = {
      titulo: 'Nuevo evento del clan',
      contenido: 'Este fin de semana hay evento especial.',
      autorId: 'admin-1',
    };

    it('crea el anuncio con los datos indicados', async () => {
      prisma.announcement.create.mockResolvedValue({
        id: 'announcement-1',
        ...validInput,
      });

      const result = await service.create(validInput);

      expect(prisma.announcement.create).toHaveBeenCalledWith({
        data: {
          titulo: 'Nuevo evento del clan',
          contenido: 'Este fin de semana hay evento especial.',
          autorId: 'admin-1',
        },
      });
      expect(result.id).toBe('announcement-1');
    });

    it('rechaza si el título está vacío', async () => {
      await expect(
        service.create({ ...validInput, titulo: '  ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.announcement.create).not.toHaveBeenCalled();
    });

    it('rechaza si el contenido está vacío', async () => {
      await expect(
        service.create({ ...validInput, contenido: '' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.announcement.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('actualiza los campos indicados', async () => {
      prisma.announcement.findUnique.mockResolvedValue({
        id: 'announcement-1',
      });
      prisma.announcement.update.mockResolvedValue({
        id: 'announcement-1',
        titulo: 'Título actualizado',
      });

      const result = await service.update('announcement-1', {
        titulo: 'Título actualizado',
      });

      expect(prisma.announcement.update).toHaveBeenCalledWith({
        where: { id: 'announcement-1' },
        data: {
          titulo: 'Título actualizado',
          contenido: undefined,
        },
      });
      expect(result.titulo).toBe('Título actualizado');
    });

    it('rechaza si el anuncio no existe', async () => {
      prisma.announcement.findUnique.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { titulo: 'X' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.announcement.update).not.toHaveBeenCalled();
    });

    it('rechaza si el título indicado está vacío', async () => {
      prisma.announcement.findUnique.mockResolvedValue({
        id: 'announcement-1',
      });

      await expect(
        service.update('announcement-1', { titulo: '   ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.announcement.update).not.toHaveBeenCalled();
    });

    it('rechaza si el contenido indicado está vacío', async () => {
      prisma.announcement.findUnique.mockResolvedValue({
        id: 'announcement-1',
      });

      await expect(
        service.update('announcement-1', { contenido: '   ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.announcement.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('elimina el anuncio existente', async () => {
      prisma.announcement.findUnique.mockResolvedValue({
        id: 'announcement-1',
      });
      prisma.announcement.delete.mockResolvedValue({ id: 'announcement-1' });

      const result = await service.remove('announcement-1');

      expect(prisma.announcement.delete).toHaveBeenCalledWith({
        where: { id: 'announcement-1' },
      });
      expect(result.id).toBe('announcement-1');
    });

    it('rechaza si el anuncio no existe', async () => {
      prisma.announcement.findUnique.mockResolvedValue(null);

      await expect(service.remove('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.announcement.delete).not.toHaveBeenCalled();
    });
  });
});
