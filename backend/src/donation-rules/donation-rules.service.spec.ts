import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DonationRulesService } from './donation-rules.service';
import type { CreateDonationRuleInput } from './donation-rules.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

describe('DonationRulesService', () => {
  let service: DonationRulesService;
  let prisma: {
    ship: { findMany: jest.Mock; findUnique: jest.Mock };
    donationRule: { findMany: jest.Mock; findUnique: jest.Mock };
    donation: {
      groupBy: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let tx: {
    donationRule: { create: jest.Mock };
    donation: { createMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };
  let discordNotifierService: {
    enviarGeneral: jest.Mock;
    enviarAccionAdmin: jest.Mock;
  };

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
      ship: { findMany: jest.fn(), findUnique: jest.fn() },
      donationRule: { findMany: jest.fn(), findUnique: jest.fn() },
      donation: {
        groupBy: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
      },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };
    discordNotifierService = {
      enviarGeneral: jest.fn(),
      enviarAccionAdmin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationRulesService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: DiscordNotifierService, useValue: discordNotifierService },
      ],
    }).compile();

    service = module.get<DonationRulesService>(DonationRulesService);
  });

  // Dataset mixto: jugador-1 tiene 2 barcos (niveles 10 y 25, evaluados de
  // forma independiente), jugador-2 un solo barco de nivel 20, jugador-3
  // nivel 15.
  function mockShips() {
    prisma.ship.findMany.mockResolvedValue([
      { id: 'ship-1a', userId: 'jugador-1', nivelMapa: 10 },
      { id: 'ship-1b', userId: 'jugador-1', nivelMapa: 25 },
      { id: 'ship-2', userId: 'jugador-2', nivelMapa: 20 },
      { id: 'ship-3', userId: 'jugador-3', nivelMapa: 15 },
    ]);
  }

  it('MAYOR_IGUAL: genera donaciones solo para barcos con nivel >= al de referencia', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ shipId: 'ship-1b' }),
        expect.objectContaining({ shipId: 'ship-2' }),
      ],
    });
  });

  it('MENOR_IGUAL: genera donaciones solo para barcos con nivel <= al de referencia', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MENOR_IGUAL',
      nivel: 20,
    });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ shipId: 'ship-1a' }),
        expect.objectContaining({ shipId: 'ship-2' }),
        expect.objectContaining({ shipId: 'ship-3' }),
      ],
    });
  });

  it('IGUAL: genera donación solo para el barco con nivel exactamente igual', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 15 });

    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ shipId: 'ship-3' })],
    });
  });

  it('evalúa cada barco de un jugador con varios de forma independiente, no por el máximo', async () => {
    mockShips();

    // jugador-1 tiene barcos en 10 y 25 — con IGUAL a 25 debe calificar solo
    // "ship-1b" (25), no "ship-1a" (10): cada barco se evalúa por su propio
    // nivel, no por el máximo entre los barcos del jugador.
    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 25 });
    expect(tx.donation.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ shipId: 'ship-1b' })],
    });
  });

  it('genera una donación por cada barco calificado de un mismo jugador, no una sola', async () => {
    mockShips();

    // Con MAYOR_IGUAL a 10, ambos barcos de jugador-1 (10 y 25) califican:
    // deben generarse 2 donaciones distintas, una por cada shipId.
    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 10,
    });

    const shipIdsGenerados = (
      tx.donation.createMany.mock.calls[0][0].data as { shipId: string }[]
    ).map((donation) => donation.shipId);

    expect(shipIdsGenerados).toEqual(
      expect.arrayContaining(['ship-1a', 'ship-1b']),
    );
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
          shipId: 'ship-1b',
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

  it('no llama a createMany si ningún barco cumple la condición', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 999 });

    expect(tx.donation.createMany).not.toHaveBeenCalled();
  });

  it('crea una notificación OBLIGACION_GENERADA por cada barco que califica', async () => {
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

  it('no notifica si ningún barco califica', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 999 });

    expect(notificationsService.createMany).not.toHaveBeenCalled();
  });

  it('avisa por el canal general de Discord al generar donaciones obligatorias', async () => {
    mockShips();

    await service.create({
      ...validInput,
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    });

    expect(discordNotifierService.enviarGeneral).toHaveBeenCalledWith(
      expect.stringContaining(validInput.motivo),
    );
  });

  it('no avisa por Discord si ningún barco califica', async () => {
    mockShips();

    await service.create({ ...validInput, condicion: 'IGUAL', nivel: 999 });

    expect(discordNotifierService.enviarGeneral).not.toHaveBeenCalled();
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

  describe('aplicarReglaABarco', () => {
    const rule = {
      id: 'rule-1',
      monto: 100,
      moneda: 'ORO',
      motivo: 'Aporte obligatorio de temporada',
      condicion: 'MAYOR_IGUAL',
      nivel: 20,
    };

    it('genera la donación si el barco califica', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-nuevo',
        userId: 'jugador-nuevo',
        nivelMapa: 25,
      });
      prisma.donation.findFirst.mockResolvedValue(null);
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-nuevo',
      });

      const result = await service.aplicarReglaABarco('rule-1', 'ship-nuevo');

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          shipId: 'ship-nuevo',
          monto: rule.monto,
          moneda: rule.moneda,
          motivo: rule.motivo,
          tipo: 'OBLIGATORIA',
          estado: 'PENDIENTE',
          donationRuleId: 'rule-1',
        },
      });
      expect(result.id).toBe('donation-1');
    });

    it('notifica al dueño del barco', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-nuevo',
        userId: 'jugador-nuevo',
        nivelMapa: 25,
      });
      prisma.donation.findFirst.mockResolvedValue(null);
      prisma.donation.create.mockResolvedValue({ id: 'donation-1' });

      await service.aplicarReglaABarco('rule-1', 'ship-nuevo');

      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          userId: 'jugador-nuevo',
          tipo: 'OBLIGACION_GENERADA',
        }),
      ]);
    });

    it('avisa por el canal general de Discord', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-nuevo',
        nombre: 'chilenita',
        userId: 'jugador-nuevo',
        nivelMapa: 25,
      });
      prisma.donation.findFirst.mockResolvedValue(null);
      prisma.donation.create.mockResolvedValue({ id: 'donation-1' });

      await service.aplicarReglaABarco('rule-1', 'ship-nuevo');

      expect(discordNotifierService.enviarGeneral).toHaveBeenCalledWith(
        expect.stringContaining('chilenita'),
      );
    });

    it('rechaza si la regla no existe', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(null);

      await expect(
        service.aplicarReglaABarco('no-existe', 'ship-nuevo'),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el barco no existe', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(
        service.aplicarReglaABarco('rule-1', 'no-existe'),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el barco ya tiene una donación generada por esta regla (duplicado)', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-nuevo',
        userId: 'jugador-nuevo',
        nivelMapa: 25,
      });
      prisma.donation.findFirst.mockResolvedValue({ id: 'donation-previa' });

      await expect(
        service.aplicarReglaABarco('rule-1', 'ship-nuevo'),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el barco no cumple la condición de la regla', async () => {
      prisma.donationRule.findUnique.mockResolvedValue(rule);
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-nuevo',
        userId: 'jugador-nuevo',
        nivelMapa: 5,
      });
      prisma.donation.findFirst.mockResolvedValue(null);

      await expect(
        service.aplicarReglaABarco('rule-1', 'ship-nuevo'),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });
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
          shipIdsAplicados: [],
        },
        {
          id: 'rule-2',
          motivo: 'Regla sin pagos',
          donacionesGeneradas: 0,
          donacionesAprobadas: 0,
          donacionesPendientes: 0,
          shipIdsAplicados: [],
        },
      ]);
    });

    it('incluye shipIdsAplicados con los barcos correctos por regla, sin mezclar entre reglas', async () => {
      prisma.donationRule.findMany.mockResolvedValue([
        { id: 'rule-1', motivo: 'Regla A' },
        { id: 'rule-2', motivo: 'Regla B' },
      ]);
      prisma.donation.groupBy.mockResolvedValue([]);
      prisma.donation.findMany.mockResolvedValue([
        { donationRuleId: 'rule-1', shipId: 'ship-1' },
        { donationRuleId: 'rule-1', shipId: 'ship-2' },
        { donationRuleId: 'rule-2', shipId: 'ship-3' },
      ]);

      const result = await service.findAllWithSummary();

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { donationRuleId: { in: ['rule-1', 'rule-2'] } },
        select: { donationRuleId: true, shipId: true },
      });
      expect(result).toEqual([
        expect.objectContaining({
          id: 'rule-1',
          shipIdsAplicados: ['ship-1', 'ship-2'],
        }),
        expect.objectContaining({
          id: 'rule-2',
          shipIdsAplicados: ['ship-3'],
        }),
      ]);
    });
  });
});
