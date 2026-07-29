import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let prisma: {
    donation: { groupBy: jest.Mock; findMany: jest.Mock };
    retorno: { findMany: jest.Mock };
    ship: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      donation: { groupBy: jest.fn(), findMany: jest.fn() },
      retorno: { findMany: jest.fn() },
      ship: { findMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);

    prisma.donation.groupBy.mockResolvedValue([]);
    prisma.donation.findMany.mockResolvedValue([]);
    prisma.retorno.findMany.mockResolvedValue([]);
    prisma.ship.findMany.mockResolvedValue([]);
  });

  describe('resumen — totalesPorMoneda', () => {
    it('suma correctamente por moneda entre todos los barcos, con 0 para la moneda sin donaciones aprobadas', async () => {
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 150 } },
        { shipId: 'ship-2', moneda: 'ORO', _sum: { monto: 50 } },
      ]);

      const result = await service.resumen({});

      expect(result.totalesPorMoneda).toEqual([
        { moneda: 'ORO', total: 200 },
        { moneda: 'PERLAS', total: 0 },
      ]);
    });

    it('solo cuenta donaciones con estado APROBADA', async () => {
      await service.resumen({});

      expect(prisma.donation.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ['shipId', 'moneda'],
          where: expect.objectContaining({ estado: 'APROBADA' }),
        }),
      );
    });

    it('aplica el rango de fechas cuando se pasan desde/hasta', async () => {
      await service.resumen({ desde: '2026-01-01', hasta: '2026-01-31' });

      expect(prisma.donation.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fecha: { gte: new Date('2026-01-01'), lte: new Date('2026-01-31') },
          }),
        }),
      );
    });

    it('rechaza una fecha "desde" inválida', async () => {
      await expect(
        service.resumen({ desde: 'no-es-una-fecha' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza una fecha "hasta" inválida', async () => {
      await expect(
        service.resumen({ hasta: 'no-es-una-fecha' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('resumen — rankingBarcos', () => {
    it('ordena de mayor a menor por moneda, separando ORO de PERLAS', async () => {
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 100 } },
        { shipId: 'ship-2', moneda: 'ORO', _sum: { monto: 300 } },
        { shipId: 'ship-1', moneda: 'PERLAS', _sum: { monto: 10 } },
      ]);
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', nombre: 'El Halcón', idCuenta: '1001' },
        { id: 'ship-2', nombre: 'La Perla Negra', idCuenta: '1002' },
      ]);

      const result = await service.resumen({});

      expect(result.rankingBarcos.ORO).toEqual([
        {
          shipId: 'ship-2',
          nombreBarco: 'La Perla Negra',
          idCuenta: '1002',
          total: 300,
        },
        {
          shipId: 'ship-1',
          nombreBarco: 'El Halcón',
          idCuenta: '1001',
          total: 100,
        },
      ]);
      expect(result.rankingBarcos.PERLAS).toEqual([
        {
          shipId: 'ship-1',
          nombreBarco: 'El Halcón',
          idCuenta: '1001',
          total: 10,
        },
      ]);
    });

    it('respeta el topN configurado', async () => {
      prisma.donation.groupBy.mockResolvedValue([
        { shipId: 'ship-1', moneda: 'ORO', _sum: { monto: 100 } },
        { shipId: 'ship-2', moneda: 'ORO', _sum: { monto: 200 } },
        { shipId: 'ship-3', moneda: 'ORO', _sum: { monto: 300 } },
      ]);
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1', nombre: 'Barco 1', idCuenta: '1' },
        { id: 'ship-2', nombre: 'Barco 2', idCuenta: '2' },
        { id: 'ship-3', nombre: 'Barco 3', idCuenta: '3' },
      ]);

      const result = await service.resumen({ topN: 2 });

      expect(result.rankingBarcos.ORO).toHaveLength(2);
      expect(result.rankingBarcos.ORO[0].shipId).toBe('ship-3');
      expect(result.rankingBarcos.ORO[1].shipId).toBe('ship-2');
    });
  });

  describe('resumen — actividadReciente', () => {
    it('combina donaciones aprobadas y retornos, ordenados por fecha descendente', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          shipId: 'ship-1',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte semanal',
          tipo: 'OPCIONAL',
          fecha: new Date('2026-01-10T00:00:00.000Z'),
          ship: { nombre: 'El Halcón', idCuenta: '1001' },
        },
      ]);
      prisma.retorno.findMany.mockResolvedValue([
        {
          id: 'retorno-1',
          shipId: 'ship-2',
          monto: 40,
          moneda: 'ORO',
          fecha: new Date('2026-01-15T00:00:00.000Z'),
          ship: { nombre: 'La Perla Negra', idCuenta: '1002' },
        },
      ]);

      const result = await service.resumen({});

      expect(result.actividadReciente).toEqual([
        expect.objectContaining({ tipo: 'RETORNO', id: 'retorno-1' }),
        expect.objectContaining({ tipo: 'DONACION', id: 'donation-1' }),
      ]);
    });

    it('respeta el límite actividadN', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          shipId: 'ship-1',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          fecha: new Date('2026-01-10T00:00:00.000Z'),
          ship: { nombre: 'El Halcón', idCuenta: '1001' },
        },
      ]);
      prisma.retorno.findMany.mockResolvedValue([
        {
          id: 'retorno-1',
          shipId: 'ship-2',
          monto: 40,
          moneda: 'ORO',
          fecha: new Date('2026-01-15T00:00:00.000Z'),
          ship: { nombre: 'La Perla Negra', idCuenta: '1002' },
        },
      ]);

      const result = await service.resumen({ actividadN: 1 });

      expect(result.actividadReciente).toHaveLength(1);
      expect(result.actividadReciente[0].id).toBe('retorno-1');
    });
  });
});
