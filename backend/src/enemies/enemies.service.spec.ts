import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EnemiesService } from './enemies.service';
import { PrismaService } from '../prisma/prisma.service';

describe('EnemiesService', () => {
  let service: EnemiesService;
  let prisma: {
    enemy: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      enemy: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [EnemiesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<EnemiesService>(EnemiesService);
  });

  describe('findAll', () => {
    it('devuelve el listado ordenado por nombre', async () => {
      prisma.enemy.findMany.mockResolvedValue([]);

      await service.findAll();

      expect(prisma.enemy.findMany).toHaveBeenCalledWith({
        orderBy: { nombre: 'asc' },
      });
    });
  });

  describe('create', () => {
    const validInput = {
      nombre: 'Rival 1',
      idJugador: 'rival-123',
      clan: 'Clan Enemigo',
      notas: 'Visto en guerra de clanes',
    };

    it('crea el enemigo con los datos indicados', async () => {
      prisma.enemy.create.mockResolvedValue({ id: 'enemy-1', ...validInput });

      const result = await service.create(validInput);

      expect(prisma.enemy.create).toHaveBeenCalledWith({
        data: {
          nombre: 'Rival 1',
          idJugador: 'rival-123',
          clan: 'Clan Enemigo',
          notas: 'Visto en guerra de clanes',
        },
      });
      expect(result.id).toBe('enemy-1');
    });

    it('permite crear sin notas', async () => {
      prisma.enemy.create.mockResolvedValue({ id: 'enemy-1' });

      await service.create({ ...validInput, notas: undefined });

      expect(prisma.enemy.create).toHaveBeenCalledWith({
        data: {
          nombre: 'Rival 1',
          idJugador: 'rival-123',
          clan: 'Clan Enemigo',
          notas: null,
        },
      });
    });

    it('rechaza si el nombre está vacío', async () => {
      await expect(
        service.create({ ...validInput, nombre: '  ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.enemy.create).not.toHaveBeenCalled();
    });

    it('rechaza si el idJugador está vacío', async () => {
      await expect(
        service.create({ ...validInput, idJugador: '' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.enemy.create).not.toHaveBeenCalled();
    });

    it('rechaza si el clan está vacío', async () => {
      await expect(service.create({ ...validInput, clan: '' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.enemy.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('actualiza los campos indicados', async () => {
      prisma.enemy.findUnique.mockResolvedValue({ id: 'enemy-1' });
      prisma.enemy.update.mockResolvedValue({
        id: 'enemy-1',
        nombre: 'Rival actualizado',
      });

      const result = await service.update('enemy-1', {
        nombre: 'Rival actualizado',
      });

      expect(prisma.enemy.update).toHaveBeenCalledWith({
        where: { id: 'enemy-1' },
        data: {
          nombre: 'Rival actualizado',
          idJugador: undefined,
          clan: undefined,
          notas: undefined,
        },
      });
      expect(result.nombre).toBe('Rival actualizado');
    });

    it('rechaza si el enemigo no existe', async () => {
      prisma.enemy.findUnique.mockResolvedValue(null);

      await expect(
        service.update('no-existe', { nombre: 'X' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.enemy.update).not.toHaveBeenCalled();
    });

    it('rechaza si el nombre indicado está vacío', async () => {
      prisma.enemy.findUnique.mockResolvedValue({ id: 'enemy-1' });

      await expect(
        service.update('enemy-1', { nombre: '   ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.enemy.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('elimina el enemigo existente', async () => {
      prisma.enemy.findUnique.mockResolvedValue({ id: 'enemy-1' });
      prisma.enemy.delete.mockResolvedValue({ id: 'enemy-1' });

      const result = await service.remove('enemy-1');

      expect(prisma.enemy.delete).toHaveBeenCalledWith({
        where: { id: 'enemy-1' },
      });
      expect(result.id).toBe('enemy-1');
    });

    it('rechaza si el enemigo no existe', async () => {
      prisma.enemy.findUnique.mockResolvedValue(null);

      await expect(service.remove('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.enemy.delete).not.toHaveBeenCalled();
    });
  });
});
