import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ShipsService } from './ships.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ShipsService', () => {
  let service: ShipsService;
  let prisma: {
    ship: { findMany: jest.Mock; createManyAndReturn: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      ship: {
        findMany: jest.fn(),
        createManyAndReturn: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ShipsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ShipsService>(ShipsService);
  });

  describe('createMany', () => {
    it('crea un solo barco asociado al userId', async () => {
      prisma.ship.findMany.mockResolvedValue([]);
      prisma.ship.createManyAndReturn.mockResolvedValue([
        {
          id: 'ship-1',
          userId: 'user-1',
          idCuenta: 'cuenta-1',
          nombre: 'El Halcón',
        },
      ]);

      const result = await service.createMany('user-1', [
        { idCuenta: 'cuenta-1', nombre: 'El Halcón' },
      ]);

      expect(prisma.ship.createManyAndReturn).toHaveBeenCalledWith({
        data: [{ userId: 'user-1', idCuenta: 'cuenta-1', nombre: 'El Halcón' }],
      });
      expect(result).toHaveLength(1);
    });

    it('crea varios barcos en una sola llamada', async () => {
      prisma.ship.findMany.mockResolvedValue([]);
      prisma.ship.createManyAndReturn.mockResolvedValue([
        {
          id: 'ship-1',
          userId: 'user-1',
          idCuenta: 'cuenta-1',
          nombre: 'El Halcón',
        },
        {
          id: 'ship-2',
          userId: 'user-1',
          idCuenta: 'cuenta-2',
          nombre: 'La Perla Negra',
        },
      ]);

      const result = await service.createMany('user-1', [
        { idCuenta: 'cuenta-1', nombre: 'El Halcón' },
        { idCuenta: 'cuenta-2', nombre: 'La Perla Negra' },
      ]);

      expect(result).toHaveLength(2);
      expect(prisma.ship.createManyAndReturn).toHaveBeenCalledWith({
        data: [
          { userId: 'user-1', idCuenta: 'cuenta-1', nombre: 'El Halcón' },
          { userId: 'user-1', idCuenta: 'cuenta-2', nombre: 'La Perla Negra' },
        ],
      });
    });

    it('rechaza si no se declara ningún barco', async () => {
      await expect(service.createMany('user-1', [])).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.ship.createManyAndReturn).not.toHaveBeenCalled();
    });

    it('rechaza si falta idCuenta o nombre en algún barco', async () => {
      await expect(
        service.createMany('user-1', [{ idCuenta: '', nombre: 'Sin ID' }]),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza ID de cuenta duplicado dentro de la misma request', async () => {
      await expect(
        service.createMany('user-1', [
          { idCuenta: 'cuenta-1', nombre: 'Barco A' },
          { idCuenta: 'cuenta-1', nombre: 'Barco B' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('rechaza ID de cuenta que ya existe en la base', async () => {
      prisma.ship.findMany.mockResolvedValue([{ idCuenta: 'cuenta-1' }]);

      await expect(
        service.createMany('user-1', [
          { idCuenta: 'cuenta-1', nombre: 'El Halcón' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.createManyAndReturn).not.toHaveBeenCalled();
    });
  });
});
