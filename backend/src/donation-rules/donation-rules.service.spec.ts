import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import type { CreateDonationRuleInput } from './donation-rules.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('DonationRulesService', () => {
  let service: DonationRulesService;
  let prisma: {
    ship: { findMany: jest.Mock };
    donationRule: { findMany: jest.Mock };
    donation: { groupBy: jest.Mock };
    $transaction: jest.Mock;
  };
  let tx: {
    donationRule: { create: jest.Mock };
    donation: { createMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };

  const validInput: CreateDonationRuleInput = {
    monto: 100,
    moneda: 'ORO',
    motivo: 'Aporte obligatorio de temporada',
    condicion: 'MAYOR_IGUAL',
    nivel: 20,
  };

  beforeEach(async () => {
    tx = {
      donationRule: {
        create: jest.fn().mockResolvedValue({ id: 'rule-1', ...validInput }),
      },
      donation: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };

    prisma = {
      ship: { findMany: jest.fn() },
      donationRule: { findMany: jest.fn() },
      donation: { groupBy: jest.fn() },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationRulesService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<DonationRulesService>(DonationRulesService);
  });

  // Dataset mixto: jugador-1 tiene 2 barcos (niveles 10 y 25 → se evalúa por
  // el más alto, 25), jugador-2 un solo barco de nivel 20, jugador-3 nivel 15.
  // La donación generada hoy (pendiente [32.2]) se le imputa al barco más
  // antiguo del jugador — para jugador-1 es "ship-1a" (aparece primero).
  function mockShips() {
    prisma.ship.findMany.mockResolvedValue([
      { id: 'ship-1a', userId: 'jugador-1', nivelMapa: 10 },
      { id: 'ship-1b', userId: 'jugador-1', nivelMapa: 25 },
      { id: 'ship-2', userId: 'jugador-2', nivelMapa: 20 },
      { id: 'ship-3', userId: 'jugador-3', nivelMapa: 15 },
    ]);
  }

  it('MAYOR_IGUAL: genera donaciones solo para jugadores con nivel >= al de referencia', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ shipId: 'ship-1a' }),
        expect.objectContaining({ shipId: 'ship-2' }),
      ],
    });
  });

  it('MENOR_IGUAL: genera donaciones solo para jugadores con nivel <= al de referencia', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MENOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ shipId: 'ship-2' }),
        expect.objectContaining({ shipId: 'ship-3' }),
      ],
    });
  });

  it('IGUAL: genera donación solo para el jugador con nivel exactamente igual', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 15 });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ shipId: 'ship-3' })],
    });
  });

  it('usa el nivel más alto entre los barcos de un jugador con varios', async () => {
    mockShips();

    // jugador-1 tiene barcos en 10 y 25 — con IGUAL a 25 debe calificar,
    // con IGUAL a 10 no (se evalúa por el máximo, no por cualquiera).
    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 25 });
    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ shipId: 'ship-1a' })],
    });
  });

  it('las donaciones generadas son tipo OBLIGATORIA y estado PENDIENTE, sin evidencia', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        {
          shipId: 'ship-1a',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte obligatorio de temporada',
          tipo: 'OBLIGATORIA',
          estado: 'PENDIENTE',
          donationRuleId: 'rule-1',
        },
        {
          shipId: 'ship-2',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte obligatorio de temporada',
          tipo: 'OBLIGATORIA',
          estado: 'PENDIENTE',
          donationRuleId: 'rule-1',
        },
      ],
    });
  });

  it('persiste el donationRuleId de la regla recién creada en cada donación generada', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ donationRuleId: 'rule-1' }),
        expect.objectContaining({ donationRuleId: 'rule-1' }),
      ],
    });
  });

  it('no llama a createMany si ningún jugador cumple la condición', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 999 });

    expect(tx.donation.createMany).not.toHaveBeenCalled();
  });

  it('crea una notificación OBLIGACION_GENERADA para cada jugador que califica', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(notificationsService.createMany).toHaveBeenCalledWith([
      expect.objectContaining({
        userId: 'jugador-1',
        tipo: 'OBLIGACION_GENERADA',
      }),
      expect.objectContaining({
        userId: 'jugador-2',
        tipo: 'OBLIGACION_GENERADA',
      }),
    ]);
  });

  it('no notifica si ningún jugador califica', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 999 });

    expect(notificationsService.createMany).not.toHaveBeenCalled();
  });

  it('crea la DonationRule con el motivo recortado', async () => {
    mockShips();

    await service.create({
      ...validInput,
      motivo: '  Aporte obligatorio  ',
    });

    expect(tx.donationRule.create).toHaveBeenCalledWith({
      data: {
        monto: 100,
        moneda: 'ORO',
        motivo: 'Aporte obligatorio',
        condicion: 'MAYOR_IGUAL',
        nivel: 20,
      },
    });
  });

  it('rechaza si el monto no es mayor a 0', async () => {
    await expect(service.create({ ...validInput, monto: 0 })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rechaza una moneda fuera de ORO/PERLAS', async () => {
    await expect(
      service.create({
        ...validInput,
        moneda: 'DOLARES' as unknown as typeof validInput.moneda,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rechaza si el motivo está vacío', async () => {
    await expect(service.create({ ...validInput, motivo: '' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rechaza una condición inválida', async () => {
    await expect(
      service.create({
        ...validInput,
        condicion: 'INVALIDA' as unknown as typeof validInput.condicion,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rechaza un nivel de referencia negativo', async () => {
    await expect(service.create({ ...validInput, nivel: -1 })).rejects.toThrow(
      BadRequestException,
    );
  });

  describe('findAllWithSummary', () => {
    it('devuelve lista vacía si no hay ninguna regla creada', async () => {
      prisma.donationRule.findMany.mockResolvedValue([]);

      const result = await service.findAllWithSummary();

      expect(result).toEqual([]);
      expect(prisma.donation.groupBy).not.toHaveBeenCalled();
    });

    it('cuenta correctamente generadas/aprobadas/pendientes por regla', async () => {
      prisma.donationRule.findMany.mockResolvedValue([
        { id: 'rule-1', motivo: 'Regla con pagos' },
        { id: 'rule-2', motivo: 'Regla sin pagos' },
      ]);
      prisma.donation.groupBy.mockResolvedValue([
        { donationRuleId: 'rule-1', estado: 'APROBADA', _count: { _all: 1 } },
        { donationRuleId: 'rule-1', estado: 'PENDIENTE', _count: { _all: 2 } },
      ]);

      const result = await service.findAllWithSummary();

      expect(prisma.donation.groupBy).toHaveBeenCalledWith({
        by: ['donationRuleId', 'estado'],
        where: { donationRuleId: { not: null } },
        _count: { _all: true },
      });
      expect(result).toEqual([
        {
          id: 'rule-1',
          motivo: 'Regla con pagos',
          donacionesGeneradas: 3,
          donacionesAprobadas: 1,
          donacionesPendientes: 2,
        },
        {
          id: 'rule-2',
          motivo: 'Regla sin pagos',
          donacionesGeneradas: 0,
          donacionesAprobadas: 0,
          donacionesPendientes: 0,
        },
      ]);
    });
  });
});
