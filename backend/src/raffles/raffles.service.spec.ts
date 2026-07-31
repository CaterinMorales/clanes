import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RafflesService } from './raffles.service';
import type { CreateSorteoInput } from './raffles.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AnnouncementsService } from '../announcements/announcements.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

describe('RafflesService', () => {
  let service: RafflesService;
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };
  let announcementsService: { create: jest.Mock };
  let discordNotifierService: {
    enviarGeneral: jest.Mock;
    enviarAccionAdmin: jest.Mock;
  };
  let prisma: {
    sorteo: {
      create: jest.Mock;
      update: jest.Mock;
      findUnique: jest.Mock;
      findMany: jest.Mock;
    };
    sorteoPremio: { findUnique: jest.Mock };
    sorteoGanador: { findFirst: jest.Mock; findMany: jest.Mock };
    sorteoParticipante: { findMany: jest.Mock };
    user: { findMany: jest.Mock };
    ship: { findMany: jest.Mock };
    donation: { groupBy: jest.Mock };
    $transaction: jest.Mock;
  };
  let tx: {
    sorteo: { create: jest.Mock; update: jest.Mock };
    sorteoParticipante: { createMany: jest.Mock; deleteMany: jest.Mock };
    sorteoPremio: {
      createMany: jest.Mock;
      deleteMany: jest.Mock;
      findMany: jest.Mock;
    };
    sorteoReglaTicket: { createMany: jest.Mock; deleteMany: jest.Mock };
    sorteoCriterioRanking: { create: jest.Mock; deleteMany: jest.Mock };
    sorteoGanador: {
      create: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
  };

  const basePremios = [{ nombre: 'Cofre legendario', orden: 0 }];

  const azarInput: CreateSorteoInput = {
    titulo: 'Sorteo de temporada',
    descripcion: 'Reglas del sorteo por azar',
    tipo: 'AZAR',
    fechaInicio: '2026-08-01T00:00:00.000Z',
    incluirTodosLosBarcos: true,
    premios: basePremios,
  };

  const ticketsInput: CreateSorteoInput = {
    titulo: 'Sorteo por tickets',
    descripcion: 'Reglas del sorteo por tickets',
    tipo: 'TICKETS',
    fechaInicio: '2026-08-01T00:00:00.000Z',
    premios: basePremios,
    reglasTicket: [
      {
        criterio: 'DONACION_ORO',
        montoPorTicket: 150_000_000,
        fechaDesde: '2026-07-01T00:00:00.000Z',
        fechaHasta: '2026-07-31T00:00:00.000Z',
      },
    ],
  };

  const rankingInput: CreateSorteoInput = {
    titulo: 'Sorteo por ranking',
    descripcion: 'Reglas del sorteo por ranking',
    tipo: 'RANKING',
    fechaInicio: '2026-08-01T00:00:00.000Z',
    premios: basePremios,
    criterioRanking: {
      criterio: 'CANTIDAD_DONACIONES_ORO',
      fechaDesde: '2026-07-01T00:00:00.000Z',
      fechaHasta: '2026-07-31T00:00:00.000Z',
    },
  };

  beforeEach(async () => {
    tx = {
      sorteo: {
        create: jest.fn().mockResolvedValue({ id: 'sorteo-1' }),
        update: jest.fn().mockResolvedValue({ id: 'sorteo-1' }),
      },
      sorteoParticipante: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      sorteoPremio: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      sorteoReglaTicket: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      sorteoCriterioRanking: {
        create: jest.fn().mockResolvedValue({ id: 'criterio-1' }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      sorteoGanador: {
        create: jest.fn().mockResolvedValue({ id: 'ganador-1' }),
        update: jest.fn().mockResolvedValue({ id: 'ganador-1' }),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue({ id: 'ganador-1' }),
      },
    };

    prisma = {
      sorteo: {
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 'sorteo-1', estado: 'BORRADOR' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      sorteoPremio: { findUnique: jest.fn() },
      sorteoGanador: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
      },
      sorteoParticipante: { findMany: jest.fn().mockResolvedValue([]) },
      user: { findMany: jest.fn().mockResolvedValue([]) },
      ship: { findMany: jest.fn().mockResolvedValue([]) },
      donation: { groupBy: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };

    notificationsService = {
      create: jest.fn(),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
    };
    announcementsService = {
      create: jest.fn().mockResolvedValue({ id: 'anuncio-1' }),
    };
    discordNotifierService = {
      enviarGeneral: jest.fn(),
      enviarAccionAdmin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RafflesService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: AnnouncementsService, useValue: announcementsService },
        { provide: DiscordNotifierService, useValue: discordNotifierService },
      ],
    }).compile();

    service = module.get<RafflesService>(RafflesService);
  });

  describe('create', () => {
    it('crea un sorteo AZAR con incluirTodosLosBarcos y sus premios', async () => {
      await service.create(azarInput);

      expect(tx.sorteo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tipo: 'AZAR',
            incluirTodosLosBarcos: true,
          }),
        }),
      );
      expect(tx.sorteoPremio.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            sorteoId: 'sorteo-1',
            nombre: 'Cofre legendario',
            orden: 0,
          }),
        ],
      });
      expect(tx.sorteoParticipante.createMany).not.toHaveBeenCalled();
      expect(prisma.sorteo.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'sorteo-1' } }),
      );
    });

    it('persiste cantidadAlAgua en 0 por defecto si no se envía', async () => {
      await service.create(azarInput);

      expect(tx.sorteoPremio.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ cantidadAlAgua: 0 })],
      });
    });

    it('persiste cantidadAlAgua con el valor enviado', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        premios: [{ nombre: 'Cofre legendario', orden: 0, cantidadAlAgua: 2 }],
      };

      await service.create(input);

      expect(tx.sorteoPremio.createMany).toHaveBeenCalledWith({
        data: [expect.objectContaining({ cantidadAlAgua: 2 })],
      });
    });

    it('rechaza un premio con cantidadAlAgua negativa', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        premios: [{ nombre: 'Cofre legendario', orden: 0, cantidadAlAgua: -1 }],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza un premio con cantidadAlAgua no entera', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        premios: [
          { nombre: 'Cofre legendario', orden: 0, cantidadAlAgua: 1.5 },
        ],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
    });

    it('rechaza AZAR sin incluirTodosLosBarcos y sin participantes', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        incluirTodosLosBarcos: false,
        participantesShipIds: [],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('crea un sorteo AZAR con participantes explícitos', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        incluirTodosLosBarcos: false,
        participantesShipIds: ['ship-1', 'ship-2'],
      };

      await service.create(input);

      expect(tx.sorteoParticipante.createMany).toHaveBeenCalledWith({
        data: [
          { sorteoId: 'sorteo-1', shipId: 'ship-1' },
          { sorteoId: 'sorteo-1', shipId: 'ship-2' },
        ],
      });
    });

    it('crea un sorteo TICKETS con sus reglas', async () => {
      await service.create(ticketsInput);

      expect(tx.sorteoReglaTicket.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            sorteoId: 'sorteo-1',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
          }),
        ],
      });
    });

    it('rechaza TICKETS sin ninguna regla de ticket', async () => {
      const input: CreateSorteoInput = {
        ...ticketsInput,
        reglasTicket: [],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza una regla de ticket con criterio ASISTENCIA_GUERRA (bloqueado)', async () => {
      const input: CreateSorteoInput = {
        ...ticketsInput,
        reglasTicket: [
          {
            criterio: 'ASISTENCIA_GUERRA',
            montoPorTicket: 1,
            fechaDesde: '2026-07-01T00:00:00.000Z',
            fechaHasta: '2026-07-31T00:00:00.000Z',
          },
        ],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
    });

    it('rechaza una regla de ticket con fechaDesde posterior a fechaHasta', async () => {
      const input: CreateSorteoInput = {
        ...ticketsInput,
        reglasTicket: [
          {
            criterio: 'DONACION_ORO',
            montoPorTicket: 1,
            fechaDesde: '2026-08-01T00:00:00.000Z',
            fechaHasta: '2026-07-01T00:00:00.000Z',
          },
        ],
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
    });

    it('crea un sorteo RANKING con su criterio', async () => {
      await service.create(rankingInput);

      expect(tx.sorteoCriterioRanking.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sorteoId: 'sorteo-1',
          criterio: 'CANTIDAD_DONACIONES_ORO',
        }),
      });
    });

    it('rechaza RANKING sin criterio configurado', async () => {
      const input: CreateSorteoInput = {
        ...rankingInput,
        criterioRanking: undefined,
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza el criterio de ranking CANTIDAD_GUERRAS (bloqueado)', async () => {
      const input: CreateSorteoInput = {
        ...rankingInput,
        criterioRanking: {
          criterio: 'CANTIDAD_GUERRAS',
          fechaDesde: '2026-07-01T00:00:00.000Z',
          fechaHasta: '2026-07-31T00:00:00.000Z',
        },
      };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
    });

    it('rechaza un sorteo sin premios', async () => {
      const input: CreateSorteoInput = { ...azarInput, premios: [] };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza un sorteo sin título', async () => {
      const input: CreateSorteoInput = { ...azarInput, titulo: '  ' };

      await expect(service.create(input)).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(service.update('sorteo-x', azarInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza editar un sorteo que ya no está en BORRADOR', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        estado: 'PUBLICADO',
      });

      await expect(service.update('sorteo-1', azarInput)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('reemplaza la config relacionada de un sorteo en BORRADOR', async () => {
      await service.update('sorteo-1', ticketsInput);

      expect(tx.sorteoParticipante.deleteMany).toHaveBeenCalledWith({
        where: { sorteoId: 'sorteo-1' },
      });
      expect(tx.sorteoPremio.deleteMany).toHaveBeenCalledWith({
        where: { sorteoId: 'sorteo-1' },
      });
      expect(tx.sorteoReglaTicket.deleteMany).toHaveBeenCalledWith({
        where: { sorteoId: 'sorteo-1' },
      });
      expect(tx.sorteoCriterioRanking.deleteMany).toHaveBeenCalledWith({
        where: { sorteoId: 'sorteo-1' },
      });
      expect(tx.sorteoReglaTicket.createMany).toHaveBeenCalled();
    });
  });

  describe('getParticipantes', () => {
    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(service.getParticipantes('sorteo-x')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('AZAR con incluirTodosLosBarcos devuelve todos los barcos de usuarios aprobados', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'AZAR',
        incluirTodosLosBarcos: true,
        participantes: [],
        reglasTicket: [],
        criteriosRanking: [],
      });
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'AZAR',
        participantes: [
          { shipId: 'ship-1', nombreBarco: 'Barco Uno', idCuenta: 'C1' },
          { shipId: 'ship-2', nombreBarco: 'Barco Dos', idCuenta: 'C2' },
        ],
      });
    });

    it('AZAR sin incluirTodosLosBarcos devuelve solo los participantes explícitos', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'AZAR',
        incluirTodosLosBarcos: false,
        participantes: [
          { ship: { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' } },
        ],
        reglasTicket: [],
        criteriosRanking: [],
      });

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'AZAR',
        participantes: [
          { shipId: 'ship-1', nombreBarco: 'Barco Uno', idCuenta: 'C1' },
        ],
      });
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('TICKETS suma los tickets de reglas combinadas (oro + perlas) para el mismo barco', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
          {
            id: 'regla-perlas',
            criterio: 'DONACION_PERLAS',
            montoPorTicket: 50_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy
        .mockResolvedValueOnce([
          { shipId: 'ship-1', _sum: { monto: 300_000_000 } }, // 2 tickets de oro
        ])
        .mockResolvedValueOnce([
          { shipId: 'ship-1', _sum: { monto: 50_000_000 } }, // 1 ticket de perlas
          { shipId: 'ship-2', _sum: { monto: 10_000_000 } }, // no alcanza para 1 ticket
        ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'TICKETS',
        participantes: [
          {
            shipId: 'ship-1',
            nombreBarco: 'Barco Uno',
            idCuenta: 'C1',
            tickets: 3,
            faltanParaProximoTicket: [
              { moneda: 'ORO', monto: 150_000_000 },
              { moneda: 'PERLAS', monto: 50_000_000 },
            ],
            progresoProximoTicket: [
              { moneda: 'ORO', actual: 0, total: 150_000_000 },
              { moneda: 'PERLAS', actual: 0, total: 50_000_000 },
            ],
          },
          {
            shipId: 'ship-2',
            nombreBarco: 'Barco Dos',
            idCuenta: 'C2',
            tickets: 0,
            faltanParaProximoTicket: [
              { moneda: 'ORO', monto: 150_000_000 },
              { moneda: 'PERLAS', monto: 40_000_000 },
            ],
            progresoProximoTicket: [
              { moneda: 'ORO', actual: 0, total: 150_000_000 },
              { moneda: 'PERLAS', actual: 10_000_000, total: 50_000_000 },
            ],
          },
        ],
      });
    });

    it('TICKETS: calcula "faltan para el próximo ticket" con donación intermedia (caso del ejemplo del plan)', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _sum: { monto: 200_000_000 } }, // 1 ticket, sobran 50M
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'TICKETS',
        participantes: [
          {
            shipId: 'ship-1',
            nombreBarco: 'Barco Uno',
            idCuenta: 'C1',
            tickets: 1,
            faltanParaProximoTicket: [{ moneda: 'ORO', monto: 100_000_000 }],
            progresoProximoTicket: [
              { moneda: 'ORO', actual: 50_000_000, total: 150_000_000 },
            ],
          },
        ],
      });
    });

    it('TICKETS: cuando el total donado es un múltiplo exacto, faltan el monto completo del próximo ticket', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _sum: { monto: 300_000_000 } }, // exacto, 2 tickets
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(
        (result.participantes[0] as { faltanParaProximoTicket: unknown[] })
          .faltanParaProximoTicket,
      ).toEqual([{ moneda: 'ORO', monto: 150_000_000 }]);
    });

    it('TICKETS: un barco recién empezando (sin donaciones para una de las reglas combinadas) ve el monto completo pendiente en esa regla', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
          {
            id: 'regla-perlas',
            criterio: 'DONACION_PERLAS',
            montoPorTicket: 50_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy
        .mockResolvedValueOnce([
          { shipId: 'ship-1', _sum: { monto: 150_000_000 } }, // 1 ticket de oro exacto
        ])
        .mockResolvedValueOnce([]); // nada donado en perlas todavía
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(
        (result.participantes[0] as { faltanParaProximoTicket: unknown[] })
          .faltanParaProximoTicket,
      ).toEqual([
        { moneda: 'ORO', monto: 150_000_000 },
        { moneda: 'PERLAS', monto: 50_000_000 },
      ]);
    });

    it('TICKETS: progresoProximoTicket expone el acumulado actual y el total por regla, combinando oro + perlas', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
          {
            id: 'regla-perlas',
            criterio: 'DONACION_PERLAS',
            montoPorTicket: 50_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy
        .mockResolvedValueOnce([
          { shipId: 'ship-1', _sum: { monto: 200_000_000 } }, // 1 ticket, 50M acumulados
        ])
        .mockResolvedValueOnce([
          { shipId: 'ship-1', _sum: { monto: 50_000_000 } }, // 1 ticket exacto, 0 acumulados
        ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(
        (result.participantes[0] as { progresoProximoTicket: unknown[] })
          .progresoProximoTicket,
      ).toEqual([
        { moneda: 'ORO', actual: 50_000_000, total: 150_000_000 },
        { moneda: 'PERLAS', actual: 0, total: 50_000_000 },
      ]);
    });

    it('TICKETS: un barco con cuenta activa pero sin ninguna donación aparece en el listado con 0 tickets', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([]); // nadie donó todavía
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco sin actividad', idCuenta: 'C1' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'TICKETS',
        participantes: [
          {
            shipId: 'ship-1',
            nombreBarco: 'Barco sin actividad',
            idCuenta: 'C1',
            tickets: 0,
            faltanParaProximoTicket: [{ moneda: 'ORO', monto: 150_000_000 }],
            progresoProximoTicket: [
              { moneda: 'ORO', actual: 0, total: 150_000_000 },
            ],
          },
        ],
      });
    });

    it('TICKETS: solo incluye barcos de usuarios aprobados (findBarcosAprobados ya filtra por estado)', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 150_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([]);
      prisma.ship.findMany.mockResolvedValueOnce([]);

      await service.getParticipantes('sorteo-1');

      expect(prisma.ship.findMany).toHaveBeenCalledWith({
        where: { user: { estado: 'APROBADO' } },
      });
    });

    it('TICKETS: a igualdad de tickets, desempata por el mayor porcentaje de avance hacia el próximo ticket', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 100_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-poco-avance', _sum: { monto: 10_000_000 } }, // 10%
        { shipId: 'ship-mucho-avance', _sum: { monto: 90_000_000 } }, // 90%
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-poco-avance', nombre: 'Poco avance', idCuenta: 'C1' },
        { id: 'ship-mucho-avance', nombre: 'Mucho avance', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(
        result.participantes.map((p: { shipId: string }) => p.shipId),
      ).toEqual(['ship-mucho-avance', 'ship-poco-avance']);
    });

    it('TICKETS: un barco con más tickets queda primero aunque tenga menos progreso que otro con menos tickets', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 100_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1-ticket', _sum: { monto: 105_000_000 } }, // 1 ticket, 5% de avance
        { shipId: 'ship-0-tickets', _sum: { monto: 95_000_000 } }, // 0 tickets, 95% de avance
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1-ticket', nombre: 'Un ticket', idCuenta: 'C1' },
        { id: 'ship-0-tickets', nombre: 'Cero tickets', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(
        result.participantes.map((p: { shipId: string }) => p.shipId),
      ).toEqual(['ship-1-ticket', 'ship-0-tickets']);
    });

    it('TICKETS: el desempate por progreso usa el mayor porcentaje entre reglas combinadas (oro + perlas), no la suma', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'TICKETS',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [
          {
            id: 'regla-oro',
            criterio: 'DONACION_ORO',
            montoPorTicket: 100_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
          {
            id: 'regla-perlas',
            criterio: 'DONACION_PERLAS',
            montoPorTicket: 100_000_000,
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
        criteriosRanking: [],
      });
      // ship-ambas-monedas: 40% en oro + 40% en perlas (si se sumara, 80%,
      // más que el 41% individual de ship-un-solo-avance).
      prisma.donation.groupBy
        .mockResolvedValueOnce([
          { shipId: 'ship-ambas-monedas', _sum: { monto: 40_000_000 } },
          { shipId: 'ship-un-solo-avance', _sum: { monto: 41_000_000 } },
        ])
        .mockResolvedValueOnce([
          { shipId: 'ship-ambas-monedas', _sum: { monto: 40_000_000 } },
        ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-ambas-monedas', nombre: 'Ambas monedas', idCuenta: 'C1' },
        { id: 'ship-un-solo-avance', nombre: 'Un solo avance', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      // Con el máximo (no la suma): ship-un-solo-avance (41%) > ship-ambas-monedas (40%).
      expect(
        result.participantes.map((p: { shipId: string }) => p.shipId),
      ).toEqual(['ship-un-solo-avance', 'ship-ambas-monedas']);
    });

    it('RANKING ordena por cantidad de donaciones de oro descendente', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'RANKING',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [],
        criteriosRanking: [
          {
            criterio: 'CANTIDAD_DONACIONES_ORO',
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _count: { _all: 2 } },
        { shipId: 'ship-2', _count: { _all: 5 } },
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'RANKING',
        participantes: [
          {
            shipId: 'ship-2',
            nombreBarco: 'Barco Dos',
            idCuenta: 'C2',
            valor: 5,
          },
          {
            shipId: 'ship-1',
            nombreBarco: 'Barco Uno',
            idCuenta: 'C1',
            valor: 2,
          },
        ],
      });
    });

    it('RANKING: un barco con cuenta activa pero sin ninguna donación aparece en el listado con valor 0', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'RANKING',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [],
        criteriosRanking: [
          {
            criterio: 'CANTIDAD_DONACIONES_ORO',
            fechaDesde: new Date('2026-07-01'),
            fechaHasta: new Date('2026-07-31'),
          },
        ],
      });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _count: { _all: 3 } },
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco sin actividad', idCuenta: 'C2' },
      ]);

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({
        tipo: 'RANKING',
        participantes: [
          {
            shipId: 'ship-1',
            nombreBarco: 'Barco Uno',
            idCuenta: 'C1',
            valor: 3,
          },
          {
            shipId: 'ship-2',
            nombreBarco: 'Barco sin actividad',
            idCuenta: 'C2',
            valor: 0,
          },
        ],
      });
    });

    it('RANKING sin criterio configurado devuelve una lista vacía', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        tipo: 'RANKING',
        incluirTodosLosBarcos: false,
        participantes: [],
        reglasTicket: [],
        criteriosRanking: [],
      });

      const result = await service.getParticipantes('sorteo-1');

      expect(result).toEqual({ tipo: 'RANKING', participantes: [] });
    });
  });

  describe('sortear', () => {
    const sorteoAzarBase = {
      id: 'sorteo-1',
      tipo: 'AZAR' as const,
      estado: 'PUBLICADO' as const,
      fechaInicio: new Date('2020-01-01T00:00:00.000Z'),
      premios: [{ id: 'premio-1', sorteoId: 'sorteo-1' }],
    };

    let randomSpy: jest.SpiedFunction<typeof Math.random>;

    afterEach(() => {
      randomSpy?.mockRestore();
    });

    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(service.sortear('sorteo-x', 'premio-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rechaza sortear un sorteo por RANKING (usa el endpoint de ranking)', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoAzarBase,
        tipo: 'RANKING',
      });

      await expect(service.sortear('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza sortear si el sorteo no está PUBLICADO/EN_CURSO', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoAzarBase,
        estado: 'BORRADOR',
      });

      await expect(service.sortear('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza sortear si todavía no llegó la fecha de inicio', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoAzarBase,
        fechaInicio: new Date('2099-01-01T00:00:00.000Z'),
      });

      await expect(service.sortear('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('lanza NotFoundException si el premio no pertenece al sorteo', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(sorteoAzarBase);

      await expect(
        service.sortear('sorteo-1', 'premio-inexistente'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rechaza sortear si el premio ya tiene un ganador vigente', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(sorteoAzarBase);
      prisma.sorteoGanador.findFirst.mockResolvedValueOnce({
        id: 'ganador-previo',
      });

      await expect(service.sortear('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza sortear si no hay participantes habilitados', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoAzarBase)
        .mockResolvedValueOnce({
          tipo: 'AZAR',
          incluirTodosLosBarcos: true,
          participantes: [],
          reglasTicket: [],
          criteriosRanking: [],
        });
      prisma.ship.findMany.mockResolvedValueOnce([]);

      await expect(service.sortear('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('AZAR: respeta las chances ponderadas (equiprobables) al elegir ganador', async () => {
      const sorteoConParticipantes = {
        ...sorteoAzarBase,
      };
      const configConParticipantes = {
        tipo: 'AZAR',
        incluirTodosLosBarcos: false,
        participantes: [
          { ship: { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' } },
          { ship: { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' } },
        ],
        reglasTicket: [],
        criteriosRanking: [],
      };

      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoConParticipantes)
        .mockResolvedValueOnce(configConParticipantes);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]);
      randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.1);

      await service.sortear('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.create).toHaveBeenCalledWith({
        data: {
          sorteoId: 'sorteo-1',
          premioId: 'premio-1',
          shipId: 'ship-1',
          estado: 'VALIDO',
        },
      });
    });

    it('AZAR: elige el segundo candidato cuando el azar cae en su tramo', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoAzarBase)
        .mockResolvedValueOnce({
          tipo: 'AZAR',
          incluirTodosLosBarcos: false,
          participantes: [
            { ship: { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' } },
            { ship: { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' } },
          ],
          reglasTicket: [],
          criteriosRanking: [],
        });
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]);
      randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.9);

      await service.sortear('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ shipId: 'ship-2' }),
        }),
      );
    });

    it('TICKETS: la probabilidad de ganar es proporcional a la cantidad de tickets', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce({ ...sorteoAzarBase, tipo: 'TICKETS' })
        .mockResolvedValueOnce({
          tipo: 'TICKETS',
          incluirTodosLosBarcos: false,
          participantes: [],
          reglasTicket: [
            {
              criterio: 'DONACION_ORO',
              montoPorTicket: 100,
              fechaDesde: new Date('2026-07-01'),
              fechaHasta: new Date('2026-07-31'),
            },
          ],
          criteriosRanking: [],
        });
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _sum: { monto: 300 } }, // 3 tickets
        { shipId: 'ship-2', _sum: { monto: 100 } }, // 1 ticket
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' },
      ]);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]);
      // total = 4 chances; 0.9 * 4 = 3.6 -> cae en el tramo del segundo (1 ticket)
      randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.9);

      await service.sortear('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ shipId: 'ship-2' }),
        }),
      );
    });

    it('marca el sorteo FINALIZADO si el premio sorteado era el último pendiente', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoAzarBase)
        .mockResolvedValueOnce({
          tipo: 'AZAR',
          incluirTodosLosBarcos: true,
          participantes: [],
          reglasTicket: [],
          criteriosRanking: [],
        });
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([
        { premioId: 'premio-1' },
      ]);

      await service.sortear('sorteo-1', 'premio-1');

      expect(tx.sorteo.update).toHaveBeenCalledWith({
        where: { id: 'sorteo-1' },
        data: { estado: 'FINALIZADO' },
      });
    });

    it('marca el sorteo EN_CURSO si quedan premios sin ganador vigente', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce({
          ...sorteoAzarBase,
          premios: [
            { id: 'premio-1', sorteoId: 'sorteo-1' },
            { id: 'premio-2', sorteoId: 'sorteo-1' },
          ],
        })
        .mockResolvedValueOnce({
          tipo: 'AZAR',
          incluirTodosLosBarcos: true,
          participantes: [],
          reglasTicket: [],
          criteriosRanking: [],
        });
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
      ]);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([
        { id: 'premio-1' },
        { id: 'premio-2' },
      ]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([
        { premioId: 'premio-1' },
      ]);

      await service.sortear('sorteo-1', 'premio-1');

      expect(tx.sorteo.update).toHaveBeenCalledWith({
        where: { id: 'sorteo-1' },
        data: { estado: 'EN_CURSO' },
      });
    });
  });

  describe('tirarAlAgua', () => {
    it('lanza NotFoundException si el premio no existe', async () => {
      prisma.sorteoPremio.findUnique.mockResolvedValueOnce(null);

      await expect(service.tirarAlAgua('sorteo-1', 'premio-x')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lanza NotFoundException si el premio pertenece a otro sorteo', async () => {
      prisma.sorteoPremio.findUnique.mockResolvedValueOnce({
        id: 'premio-1',
        sorteoId: 'otro-sorteo',
      });

      await expect(service.tirarAlAgua('sorteo-1', 'premio-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rechaza si el premio no tiene un ganador vigente para anular', async () => {
      prisma.sorteoPremio.findUnique.mockResolvedValueOnce({
        id: 'premio-1',
        sorteoId: 'sorteo-1',
      });
      prisma.sorteoGanador.findFirst.mockResolvedValueOnce(null);

      await expect(service.tirarAlAgua('sorteo-1', 'premio-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('anula el ganador vigente sin borrarlo y recalcula el estado del sorteo', async () => {
      prisma.sorteoPremio.findUnique.mockResolvedValueOnce({
        id: 'premio-1',
        sorteoId: 'sorteo-1',
      });
      prisma.sorteoGanador.findFirst.mockResolvedValueOnce({
        id: 'ganador-1',
        estado: 'VALIDO',
      });
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]); // ya no queda ganador válido

      await service.tirarAlAgua('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.update).toHaveBeenCalledWith({
        where: { id: 'ganador-1' },
        data: { estado: 'ANULADO' },
      });
      expect(tx.sorteo.update).toHaveBeenCalledWith({
        where: { id: 'sorteo-1' },
        data: { estado: 'EN_CURSO' },
      });
    });
  });

  describe('asignarPorRanking', () => {
    const sorteoRankingBase = {
      id: 'sorteo-1',
      tipo: 'RANKING' as const,
      estado: 'PUBLICADO' as const,
      fechaInicio: new Date('2020-01-01T00:00:00.000Z'),
      premios: [{ id: 'premio-1', sorteoId: 'sorteo-1' }],
    };

    const configRanking = {
      tipo: 'RANKING',
      incluirTodosLosBarcos: false,
      participantes: [],
      reglasTicket: [],
      criteriosRanking: [
        {
          criterio: 'CANTIDAD_DONACIONES_ORO',
          fechaDesde: new Date('2026-07-01'),
          fechaHasta: new Date('2026-07-31'),
        },
      ],
    };

    function mockRankingOrdenado() {
      // ranking descendente: ship-2 (5) > ship-1 (2)
      prisma.donation.groupBy.mockResolvedValueOnce([
        { shipId: 'ship-1', _count: { _all: 2 } },
        { shipId: 'ship-2', _count: { _all: 5 } },
      ]);
      prisma.ship.findMany.mockResolvedValueOnce([
        { id: 'ship-1', nombre: 'Barco Uno', idCuenta: 'C1' },
        { id: 'ship-2', nombre: 'Barco Dos', idCuenta: 'C2' },
      ]);
    }

    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.asignarPorRanking('sorteo-x', 'premio-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rechaza asignar por ranking un sorteo que no es de tipo RANKING', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoRankingBase,
        tipo: 'AZAR',
      });

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el sorteo no está PUBLICADO/EN_CURSO', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoRankingBase,
        estado: 'BORRADOR',
      });

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si todavía no llegó la fecha de inicio', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        ...sorteoRankingBase,
        fechaInicio: new Date('2099-01-01T00:00:00.000Z'),
      });

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('lanza NotFoundException si el premio no pertenece al sorteo', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(sorteoRankingBase);

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-inexistente'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rechaza si el premio ya tiene un ganador vigente', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(sorteoRankingBase);
      prisma.sorteoGanador.findFirst.mockResolvedValueOnce({
        id: 'ganador-previo',
      });

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('asigna el primer puesto del ranking cuando no hay ganadores previos', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoRankingBase)
        .mockResolvedValueOnce(configRanking);
      mockRankingOrdenado();
      prisma.sorteoGanador.findMany.mockResolvedValueOnce([]);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]);

      await service.asignarPorRanking('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.create).toHaveBeenCalledWith({
        data: {
          sorteoId: 'sorteo-1',
          premioId: 'premio-1',
          shipId: 'ship-2',
          estado: 'VALIDO',
        },
      });
    });

    it('excluye barcos con historial en el sorteo (VALIDO o ANULADO) y avanza al siguiente puesto', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoRankingBase)
        .mockResolvedValueOnce(configRanking);
      mockRankingOrdenado();
      // ship-2 (1er puesto) ya tiene un registro en este sorteo (aunque haya
      // sido anulado con "tirar al agua") — no vuelve a elegirse.
      prisma.sorteoGanador.findMany.mockResolvedValueOnce([
        { shipId: 'ship-2' },
      ]);
      tx.sorteoPremio.findMany.mockResolvedValueOnce([{ id: 'premio-1' }]);
      tx.sorteoGanador.findMany.mockResolvedValueOnce([]);

      await service.asignarPorRanking('sorteo-1', 'premio-1');

      expect(tx.sorteoGanador.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ shipId: 'ship-1' }),
        }),
      );
    });

    it('rechaza si ya no quedan candidatos disponibles en el ranking', async () => {
      prisma.sorteo.findUnique
        .mockResolvedValueOnce(sorteoRankingBase)
        .mockResolvedValueOnce(configRanking);
      mockRankingOrdenado();
      prisma.sorteoGanador.findMany.mockResolvedValueOnce([
        { shipId: 'ship-1' },
        { shipId: 'ship-2' },
      ]);

      await expect(
        service.asignarPorRanking('sorteo-1', 'premio-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('publicar', () => {
    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(service.publicar('sorteo-x', 'admin-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rechaza publicar un sorteo que no está en borrador', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo de prueba',
        tipo: 'AZAR',
        estado: 'PUBLICADO',
        incluirTodosLosBarcos: true,
      });

      await expect(service.publicar('sorteo-1', 'admin-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.sorteo.update).not.toHaveBeenCalled();
      expect(announcementsService.create).not.toHaveBeenCalled();
    });

    it('AZAR con incluirTodosLosBarcos notifica a todos los jugadores aprobados', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo de prueba',
        tipo: 'AZAR',
        estado: 'BORRADOR',
        incluirTodosLosBarcos: true,
      });
      prisma.user.findMany.mockResolvedValueOnce([
        { id: 'user-1' },
        { id: 'user-2' },
      ]);

      await service.publicar('sorteo-1', 'admin-1');

      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          userId: 'user-1',
          tipo: 'SORTEO_PUBLICADO',
          referenciaId: 'sorteo-1',
        }),
        expect.objectContaining({
          userId: 'user-2',
          tipo: 'SORTEO_PUBLICADO',
          referenciaId: 'sorteo-1',
        }),
      ]);
      expect(prisma.sorteo.update).toHaveBeenCalledWith({
        where: { id: 'sorteo-1' },
        data: { estado: 'PUBLICADO' },
      });
      expect(announcementsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: expect.stringContaining('Sorteo de prueba'),
          autorId: 'admin-1',
        }),
      );
      expect(discordNotifierService.enviarGeneral).toHaveBeenCalledWith(
        expect.stringContaining('Sorteo de prueba'),
      );
    });

    it('AZAR con participantes explícitos solo notifica a los dueños de esos barcos, sin duplicar', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo de prueba',
        tipo: 'AZAR',
        estado: 'BORRADOR',
        incluirTodosLosBarcos: false,
      });
      prisma.sorteoParticipante.findMany.mockResolvedValueOnce([
        { ship: { userId: 'user-1' } },
        { ship: { userId: 'user-1' } }, // mismo dueño, 2 barcos participantes
        { ship: { userId: 'user-2' } },
      ]);

      await service.publicar('sorteo-1', 'admin-1');

      expect(prisma.user.findMany).not.toHaveBeenCalled();
      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({ userId: 'user-1' }),
        expect.objectContaining({ userId: 'user-2' }),
      ]);
    });

    it('TICKETS notifica a todos los jugadores aprobados (cualquiera puede calificar)', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo por tickets',
        tipo: 'TICKETS',
        estado: 'BORRADOR',
        incluirTodosLosBarcos: false,
      });
      prisma.user.findMany.mockResolvedValueOnce([{ id: 'user-1' }]);

      await service.publicar('sorteo-1', 'admin-1');

      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({ userId: 'user-1' }),
      ]);
    });

    it('no llama a createMany si no hay destinatarios, pero igual publica el anuncio', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo de prueba',
        tipo: 'AZAR',
        estado: 'BORRADOR',
        incluirTodosLosBarcos: true,
      });
      prisma.user.findMany.mockResolvedValueOnce([]);

      await service.publicar('sorteo-1', 'admin-1');

      expect(notificationsService.createMany).not.toHaveBeenCalled();
      expect(announcementsService.create).toHaveBeenCalled();
    });

    it('el anuncio automático incluye un link a la pantalla de participantes del sorteo', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        titulo: 'Sorteo de prueba',
        tipo: 'AZAR',
        estado: 'BORRADOR',
        incluirTodosLosBarcos: true,
      });
      prisma.user.findMany.mockResolvedValueOnce([{ id: 'user-1' }]);

      await service.publicar('sorteo-1', 'admin-1');

      expect(announcementsService.create).toHaveBeenCalledWith(
        expect.objectContaining({ linkUrl: '/sorteos/sorteo-1' }),
      );
    });
  });

  describe('findPublicados', () => {
    it('solo pide sorteos PUBLICADO/EN_CURSO y visibles para jugadores, ordenados por fecha de inicio', async () => {
      prisma.sorteo.findMany.mockResolvedValueOnce([]);

      await service.findPublicados();

      expect(prisma.sorteo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            estado: { in: ['PUBLICADO', 'EN_CURSO'] },
            visibleParaJugadores: true,
          },
          orderBy: { fechaInicio: 'asc' },
        }),
      );
    });
  });

  describe('actualizarVisibilidad', () => {
    it('actualiza visibleParaJugadores con el valor indicado', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        estado: 'PUBLICADO',
      });
      prisma.sorteo.update.mockResolvedValueOnce({ id: 'sorteo-1' });
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        estado: 'PUBLICADO',
      });

      await service.actualizarVisibilidad('sorteo-1', false);

      expect(prisma.sorteo.update).toHaveBeenCalledWith({
        where: { id: 'sorteo-1' },
        data: { visibleParaJugadores: false },
      });
    });

    it('lanza NotFoundException si el sorteo no existe', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.actualizarVisibilidad('sorteo-x', false),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.sorteo.update).not.toHaveBeenCalled();
    });

    it('devuelve el sorteo actualizado', async () => {
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        estado: 'PUBLICADO',
      });
      prisma.sorteo.update.mockResolvedValueOnce({ id: 'sorteo-1' });
      prisma.sorteo.findUnique.mockResolvedValueOnce({
        id: 'sorteo-1',
        estado: 'PUBLICADO',
        visibleParaJugadores: true,
      });

      const result = await service.actualizarVisibilidad('sorteo-1', true);

      expect(result).toEqual(
        expect.objectContaining({ id: 'sorteo-1', visibleParaJugadores: true }),
      );
    });
  });
});
