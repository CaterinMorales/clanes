import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RafflesService } from './raffles.service';
import type { CreateSorteoInput } from './raffles.service';
import { PrismaService } from '../prisma/prisma.service';

describe('RafflesService', () => {
  let service: RafflesService;
  let prisma: {
    sorteo: {
      create: jest.Mock;
      update: jest.Mock;
      findUnique: jest.Mock;
      findMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let tx: {
    sorteo: { create: jest.Mock; update: jest.Mock };
    sorteoParticipante: { createMany: jest.Mock; deleteMany: jest.Mock };
    sorteoPremio: { createMany: jest.Mock; deleteMany: jest.Mock };
    sorteoReglaTicket: { createMany: jest.Mock; deleteMany: jest.Mock };
    sorteoCriterioRanking: { create: jest.Mock; deleteMany: jest.Mock };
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
      },
      sorteoReglaTicket: {
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      sorteoCriterioRanking: {
        create: jest.fn().mockResolvedValue({ id: 'criterio-1' }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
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
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        callback(tx),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RafflesService,
        { provide: PrismaService, useValue: prisma },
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

    it('rechaza AZAR sin incluirTodosLosBarcos y sin participantes', async () => {
      const input: CreateSorteoInput = {
        ...azarInput,
        incluirTodosLosBarcos: false,
        participantesShipIds: [],
      };

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza un sorteo sin premios', async () => {
      const input: CreateSorteoInput = { ...azarInput, premios: [] };

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rechaza un sorteo sin título', async () => {
      const input: CreateSorteoInput = { ...azarInput, titulo: '  ' };

      await expect(service.create(input)).rejects.toThrow(
        BadRequestException,
      );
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
});
