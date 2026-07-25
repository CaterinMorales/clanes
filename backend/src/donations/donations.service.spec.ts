import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DonationsService } from './donations.service';
import type {
  CreateDonationInput,
  CreateDonationRequestInput,
} from './donations.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('DonationsService', () => {
  let service: DonationsService;
  let prisma: {
    donation: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    user: { findUnique: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };

  beforeEach(async () => {
    prisma = {
      donation: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      user: { findUnique: jest.fn() },
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<DonationsService>(DonationsService);
  });

  describe('createDirect', () => {
    const validInput: CreateDonationInput = {
      userId: 'user-1',
      monto: 100,
      moneda: 'ORO',
      motivo: 'Aporte al evento',
      tipo: 'OPCIONAL',
    };

    it('crea la donación ya en estado APROBADA', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        ...validInput,
        estado: 'APROBADA',
      });

      const result = await service.createDirect(validInput);

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte al evento',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
        },
      });
      expect(result.estado).toBe('APROBADA');
    });

    it('rechaza si el monto no es mayor a 0', async () => {
      await expect(
        service.createDirect({ ...validInput, monto: 0 }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza una moneda fuera de ORO/PERLAS', async () => {
      await expect(
        service.createDirect({
          ...validInput,
          moneda: 'DOLARES' as unknown as typeof validInput.moneda,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el motivo está vacío', async () => {
      await expect(
        service.createDirect({ ...validInput, motivo: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza un tipo de donación inválido', async () => {
      await expect(
        service.createDirect({
          ...validInput,
          tipo: 'INVALIDO' as unknown as typeof validInput.tipo,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el jugador destinatario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.createDirect(validInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });
  });

  describe('createRequest', () => {
    const validInput: CreateDonationRequestInput = {
      monto: 50,
      moneda: 'PERLAS',
      motivo: 'Solicitud voluntaria',
    };
    const evidenciaUrl =
      'https://res.cloudinary.com/demo/image/upload/evidencia.jpg';

    it('crea la donación en estado PENDIENTE, tipo OPCIONAL, con la evidencia', async () => {
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        ...validInput,
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
      });

      const result = await service.createRequest(
        'user-1',
        validInput,
        evidenciaUrl,
      );

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          monto: 50,
          moneda: 'PERLAS',
          motivo: 'Solicitud voluntaria',
          tipo: 'OPCIONAL',
          estado: 'PENDIENTE',
          evidenciaUrl,
        },
      });
      expect(result.estado).toBe('PENDIENTE');
      expect(result.tipo).toBe('OPCIONAL');
    });

    it('rechaza la solicitud si no se adjuntó evidencia', async () => {
      await expect(
        service.createRequest('user-1', validInput, undefined),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el monto no es mayor a 0, incluso con evidencia', async () => {
      await expect(
        service.createRequest(
          'user-1',
          { ...validInput, monto: 0 },
          evidenciaUrl,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });
  });

  const shipsInclude = {
    user: {
      select: {
        ships: {
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: { nombre: true },
        },
      },
    },
  };

  describe('findAll', () => {
    it('sin filtros, devuelve todas las donaciones con el nombre del barco (no del jugador)', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
          user: { ships: [{ nombre: 'El Halcón' }] },
        },
      ]);

      const result = await service.findAll({});

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: {},
        include: shipsInclude,
        orderBy: { fecha: 'desc' },
      });
      expect(result).toEqual([
        {
          id: 'donation-1',
          barco: 'El Halcón',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
        },
      ]);
    });

    it('usa "—" cuando el jugador no tiene barcos declarados', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
          user: { ships: [] },
        },
      ]);

      const result = await service.findAll({});

      expect(result[0].barco).toBe('—');
    });

    it('combina filtro de tipo y estado en el where', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findAll({ tipo: 'MULTA', estado: 'PENDIENTE' });

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { tipo: 'MULTA', estado: 'PENDIENTE' },
        include: shipsInclude,
        orderBy: { fecha: 'desc' },
      });
    });

    it('rechaza un filtro de tipo inválido', async () => {
      await expect(service.findAll({ tipo: 'INVALIDO' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.findMany).not.toHaveBeenCalled();
    });

    it('rechaza un filtro de estado inválido', async () => {
      await expect(service.findAll({ estado: 'INVALIDO' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findPending', () => {
    it('consulta solo donaciones OPCIONAL en estado PENDIENTE, incluyendo evidenciaUrl', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          monto: 50,
          moneda: 'PERLAS',
          fecha: new Date('2026-01-02'),
          motivo: 'Solicitud',
          tipo: 'OPCIONAL',
          estado: 'PENDIENTE',
          evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
          user: { ships: [{ nombre: 'El Halcón' }] },
        },
      ]);

      const result = await service.findPending();

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { estado: 'PENDIENTE', tipo: 'OPCIONAL' },
        include: shipsInclude,
        orderBy: { fecha: 'desc' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].estado).toBe('PENDIENTE');
      expect(result[0].evidenciaUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/x.jpg',
      );
    });

    it('no incluye donaciones OBLIGATORIA ni MULTA aunque estén PENDIENTE', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findPending();

      expect(prisma.donation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { estado: 'PENDIENTE', tipo: 'OPCIONAL' },
        }),
      );
    });
  });

  describe('findMe', () => {
    it('filtra estrictamente por el userId indicado', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findMe('user-1');

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { fecha: 'desc' },
      });
    });

    it('incluye donaciones en los tres estados y expone motivoRechazo/comentarioAdmin', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-03'),
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
        },
        {
          id: 'donation-2',
          monto: 50,
          moneda: 'PERLAS',
          fecha: new Date('2026-01-02'),
          motivo: 'Solicitud',
          tipo: 'OPCIONAL',
          estado: 'PENDIENTE',
          evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
          comentarioAdmin: null,
          motivoRechazo: null,
        },
        {
          id: 'donation-3',
          monto: 20,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Multa',
          tipo: 'MULTA',
          estado: 'RECHAZADA',
          evidenciaUrl: null,
          comentarioAdmin: 'Ver comentario del admin',
          motivoRechazo: 'Evidencia poco clara',
        },
      ]);

      const result = await service.findMe('user-1');

      expect(result).toEqual([
        expect.objectContaining({ id: 'donation-1', estado: 'APROBADA' }),
        expect.objectContaining({ id: 'donation-2', estado: 'PENDIENTE' }),
        expect.objectContaining({
          id: 'donation-3',
          estado: 'RECHAZADA',
          motivoRechazo: 'Evidencia poco clara',
          comentarioAdmin: 'Ver comentario del admin',
        }),
      ]);
    });
  });

  describe('approve', () => {
    it('cambia el estado a APROBADA', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        motivo: 'Aporte al evento',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        estado: 'APROBADA',
      });

      const result = await service.approve('donation-1');

      expect(prisma.donation.update).toHaveBeenCalledWith({
        where: { id: 'donation-1' },
        data: { estado: 'APROBADA' },
      });
      expect(result.estado).toBe('APROBADA');
    });

    it('crea una notificación DONACION_APROBADA para el dueño de la donación', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        motivo: 'Aporte al evento',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        estado: 'APROBADA',
      });

      await service.approve('donation-1');

      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          tipo: 'DONACION_APROBADA',
        }),
      );
    });

    it('lanza NotFoundException si la donación no existe', async () => {
      prisma.donation.findUnique.mockResolvedValue(null);

      await expect(service.approve('no-existe')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza si la donación ya no está PENDIENTE', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        estado: 'APROBADA',
      });

      await expect(service.approve('donation-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });
  });

  describe('reject', () => {
    it('cambia el estado a RECHAZADA y persiste motivoRechazo', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        motivo: 'Solicitud voluntaria',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        estado: 'RECHAZADA',
        motivoRechazo: 'Evidencia poco clara',
      });

      const result = await service.reject('donation-1', 'Evidencia poco clara');

      expect(prisma.donation.update).toHaveBeenCalledWith({
        where: { id: 'donation-1' },
        data: { estado: 'RECHAZADA', motivoRechazo: 'Evidencia poco clara' },
      });
      expect(result.estado).toBe('RECHAZADA');
      expect(result.motivoRechazo).toBe('Evidencia poco clara');
    });

    it('crea una notificación DONACION_RECHAZADA con el motivo incluido en el mensaje', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        motivo: 'Solicitud voluntaria',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        estado: 'RECHAZADA',
        motivoRechazo: 'Evidencia poco clara',
      });

      await service.reject('donation-1', 'Evidencia poco clara');

      expect(notificationsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          tipo: 'DONACION_RECHAZADA',
          mensaje:
            'Tu donación de Solicitud voluntaria fue rechazada. Motivo: Evidencia poco clara',
        }),
      );
    });

    it('rechaza sin motivoRechazo', async () => {
      await expect(service.reject('donation-1', '')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.findUnique).not.toHaveBeenCalled();
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si la donación no existe', async () => {
      prisma.donation.findUnique.mockResolvedValue(null);

      await expect(
        service.reject('no-existe', 'Motivo válido'),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza si la donación ya no está PENDIENTE', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        estado: 'RECHAZADA',
      });

      await expect(
        service.reject('donation-1', 'Motivo válido'),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });
  });
});
