import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DonationsService } from './donations.service';
import type {
  CreateDonationInput,
  CreateDonationRequestInput,
  UpdateDonationInput,
} from './donations.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

describe('DonationsService', () => {
  let service: DonationsService;
  let prisma: {
    donation: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    ship: { findUnique: jest.Mock; findMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };
  let discordNotifierService: {
    enviarGeneral: jest.Mock;
    enviarAccionAdmin: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      donation: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      ship: { findUnique: jest.fn(), findMany: jest.fn() },
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };
    discordNotifierService = {
      enviarGeneral: jest.fn(),
      enviarAccionAdmin: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: DiscordNotifierService, useValue: discordNotifierService },
      ],
    }).compile();

    service = module.get<DonationsService>(DonationsService);
  });

  describe('createDirect', () => {
    const validInput: CreateDonationInput = {
      shipId: 'ship-1',
      monto: 100,
      moneda: 'ORO',
      motivo: 'Aporte al evento',
      tipo: 'OPCIONAL',
    };

    it('crea la donación ya en estado APROBADA', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        ...validInput,
        estado: 'APROBADA',
      });

      const result = await service.createDirect(validInput);

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          shipId: 'ship-1',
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

    it('rechaza si el barco destinatario no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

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

    it('crea la donación en estado PENDIENTE, tipo OPCIONAL, con la evidencia, usando el único barco del jugador', async () => {
      prisma.ship.findMany.mockResolvedValue([{ id: 'ship-1' }]);
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        ...validInput,
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
        ship: { nombre: 'chilenita' },
      });

      const result = await service.createRequest(
        'user-1',
        validInput,
        evidenciaUrl,
      );

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          shipId: 'ship-1',
          monto: 50,
          moneda: 'PERLAS',
          motivo: 'Solicitud voluntaria',
          tipo: 'OPCIONAL',
          estado: 'PENDIENTE',
          evidenciaUrl,
        },
        include: { ship: { select: { nombre: true } } },
      });
      expect(result.estado).toBe('PENDIENTE');
      expect(result.tipo).toBe('OPCIONAL');
    });

    it('avisa por el canal de acciones de Discord al quedar pendiente de revisión', async () => {
      prisma.ship.findMany.mockResolvedValue([{ id: 'ship-1' }]);
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        ...validInput,
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
        ship: { nombre: 'chilenita' },
      });

      await service.createRequest('user-1', validInput, evidenciaUrl);

      expect(discordNotifierService.enviarAccionAdmin).toHaveBeenCalledWith(
        expect.stringContaining('chilenita'),
      );
    });

    it('usa el shipId indicado si se pasa explícitamente y pertenece al jugador', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-2',
        userId: 'user-1',
      });
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        ship: { nombre: 'chilenita' },
      });

      await service.createRequest(
        'user-1',
        { ...validInput, shipId: 'ship-2' },
        evidenciaUrl,
      );

      expect(prisma.donation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ shipId: 'ship-2' }),
        }),
      );
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('rechaza con ForbiddenException si el shipId indicado no pertenece al jugador', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-2',
        userId: 'otro-usuario',
      });

      await expect(
        service.createRequest(
          'user-1',
          { ...validInput, shipId: 'ship-2' },
          evidenciaUrl,
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el jugador no declaró ningún barco', async () => {
      prisma.ship.findMany.mockResolvedValue([]);

      await expect(
        service.createRequest('user-1', validInput, evidenciaUrl),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza y pide indicar el barco si el jugador tiene más de una cuenta', async () => {
      prisma.ship.findMany.mockResolvedValue([
        { id: 'ship-1' },
        { id: 'ship-2' },
      ]);

      await expect(
        service.createRequest('user-1', validInput, evidenciaUrl),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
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

  const shipInclude = { ship: { select: { nombre: true } } };

  describe('findAll', () => {
    it('sin filtros, devuelve todas las donaciones con el nombre del barco real de la donación', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          shipId: 'ship-1',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
          ship: { nombre: 'El Halcón' },
        },
      ]);

      const result = await service.findAll({});

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: {},
        include: shipInclude,
        orderBy: { fecha: 'desc' },
      });
      expect(result).toEqual([
        {
          id: 'donation-1',
          shipId: 'ship-1',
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

    it('combina filtro de tipo y estado en el where', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findAll({ tipo: 'MULTA', estado: 'PENDIENTE' });

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { tipo: 'MULTA', estado: 'PENDIENTE' },
        include: shipInclude,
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
    it('consulta donaciones PENDIENTE con evidencia ya cargada, sin importar el tipo', async () => {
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
          ship: { nombre: 'El Halcón' },
        },
      ]);

      const result = await service.findPending();

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { estado: 'PENDIENTE', evidenciaUrl: { not: null } },
        include: shipInclude,
        orderBy: { fecha: 'desc' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].estado).toBe('PENDIENTE');
      expect(result[0].evidenciaUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/x.jpg',
      );
    });

    it('no filtra por tipo — una OBLIGATORIA/MULTA con evidencia ya cargada sí aparece', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findPending();

      expect(prisma.donation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { estado: 'PENDIENTE', evidenciaUrl: { not: null } },
        }),
      );
    });
  });

  describe('attachEvidence', () => {
    const evidenciaUrl =
      'https://res.cloudinary.com/demo/image/upload/pago.jpg';

    it('sube la evidencia a una donación propia, pendiente y sin evidencia previa', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'user-1', nombre: 'chilenita' },
        estado: 'PENDIENTE',
        evidenciaUrl: null,
        motivo: 'Multa pendiente',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        evidenciaUrl,
      });

      const result = await service.attachEvidence(
        'donation-1',
        'user-1',
        evidenciaUrl,
      );

      expect(prisma.donation.update).toHaveBeenCalledWith({
        where: { id: 'donation-1' },
        data: { evidenciaUrl },
      });
      expect(result.evidenciaUrl).toBe(evidenciaUrl);
    });

    it('avisa por el canal de acciones de Discord al quedar pendiente de revisión', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'user-1', nombre: 'chilenita' },
        estado: 'PENDIENTE',
        evidenciaUrl: null,
        motivo: 'Multa pendiente',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        evidenciaUrl,
      });

      await service.attachEvidence('donation-1', 'user-1', evidenciaUrl);

      expect(discordNotifierService.enviarAccionAdmin).toHaveBeenCalledWith(
        expect.stringContaining('chilenita'),
      );
    });

    it('lanza NotFoundException si la donación no existe', async () => {
      prisma.donation.findUnique.mockResolvedValue(null);

      await expect(
        service.attachEvidence('no-existe', 'user-1', evidenciaUrl),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza con ForbiddenException si la donación no es del usuario', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'otro-usuario' },
        estado: 'PENDIENTE',
        evidenciaUrl: null,
      });

      await expect(
        service.attachEvidence('donation-1', 'user-1', evidenciaUrl),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza si la donación ya no está PENDIENTE', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'user-1' },
        estado: 'APROBADA',
        evidenciaUrl: null,
      });

      await expect(
        service.attachEvidence('donation-1', 'user-1', evidenciaUrl),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza si la donación ya tiene evidencia cargada', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'user-1' },
        estado: 'PENDIENTE',
        evidenciaUrl: 'https://res.cloudinary.com/demo/image/upload/ya.jpg',
      });

      await expect(
        service.attachEvidence('donation-1', 'user-1', evidenciaUrl),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });
  });

  describe('findMe', () => {
    it('filtra por los barcos del userId indicado, incluyendo el nombre del barco', async () => {
      prisma.donation.findMany.mockResolvedValue([]);

      await service.findMe('user-1');

      expect(prisma.donation.findMany).toHaveBeenCalledWith({
        where: { ship: { userId: 'user-1' } },
        include: { ship: { select: { nombre: true, idCuenta: true } } },
        orderBy: { fecha: 'desc' },
      });
    });

    it('expone el nombre del barco de cada donación, para distinguir cuentas de un mismo jugador', async () => {
      prisma.donation.findMany.mockResolvedValue([
        {
          id: 'donation-1',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OBLIGATORIA',
          estado: 'PENDIENTE',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
          ship: { nombre: 'chilenita', idCuenta: '3027' },
        },
        {
          id: 'donation-2',
          monto: 100,
          moneda: 'ORO',
          fecha: new Date('2026-01-01'),
          motivo: 'Aporte',
          tipo: 'OBLIGATORIA',
          estado: 'PENDIENTE',
          evidenciaUrl: null,
          comentarioAdmin: null,
          motivoRechazo: null,
          ship: { nombre: 'chilenitaa', idCuenta: '3109' },
        },
      ]);

      const result = await service.findMe('user-1');

      expect(result).toEqual([
        expect.objectContaining({
          id: 'donation-1',
          barco: 'chilenita',
          idCuenta: '3027',
        }),
        expect.objectContaining({
          id: 'donation-2',
          barco: 'chilenitaa',
          idCuenta: '3109',
        }),
      ]);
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
          ship: { nombre: 'El Halcón', idCuenta: '1000' },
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
          ship: { nombre: 'El Halcón', idCuenta: '1000' },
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
          ship: { nombre: 'El Halcón', idCuenta: '1000' },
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
        ship: { userId: 'user-1' },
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

    it('crea una notificación DONACION_APROBADA para el dueño del barco', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        ship: { userId: 'user-1' },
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
        ship: { userId: 'user-1' },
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
        ship: { userId: 'user-1' },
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
        ship: { userId: 'user-1' },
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
        ship: { userId: 'user-1' },
        estado: 'RECHAZADA',
      });

      await expect(
        service.reject('donation-1', 'Motivo válido'),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });
  });

  describe('updateDonation', () => {
    const input: UpdateDonationInput = {
      shipId: 'ship-1',
      monto: 150_000_000,
      moneda: 'ORO',
      motivo: 'Corrección de monto',
    };

    it('edita una donación PENDIENTE', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({
        id: 'donation-1',
        ...input,
        estado: 'PENDIENTE',
      });

      const result = await service.updateDonation('donation-1', input);

      expect(prisma.donation.update).toHaveBeenCalledWith({
        where: { id: 'donation-1' },
        data: {
          shipId: 'ship-1',
          monto: 150_000_000,
          moneda: 'ORO',
          motivo: 'Corrección de monto',
        },
      });
      expect(result.motivo).toBe('Corrección de monto');
    });

    it('recorta espacios del motivo', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({});

      await service.updateDonation('donation-1', {
        ...input,
        motivo: '  Con espacios  ',
      });

      expect(prisma.donation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ motivo: 'Con espacios' }),
        }),
      );
    });

    it('lanza NotFoundException si la donación no existe', async () => {
      prisma.donation.findUnique.mockResolvedValue(null);

      await expect(service.updateDonation('no-existe', input)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza editar una donación APROBADA', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'APROBADA',
      });

      await expect(service.updateDonation('donation-1', input)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza editar una donación RECHAZADA', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'RECHAZADA',
      });

      await expect(service.updateDonation('donation-1', input)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('rechaza un monto inválido', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'PENDIENTE',
      });

      await expect(
        service.updateDonation('donation-1', { ...input, monto: 0 }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('valida que el nuevo barco exista si se reasigna la donación', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'PENDIENTE',
      });
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(
        service.updateDonation('donation-1', { ...input, shipId: 'ship-2' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ship.findUnique).toHaveBeenCalledWith({
        where: { id: 'ship-2' },
      });
      expect(prisma.donation.update).not.toHaveBeenCalled();
    });

    it('no valida el barco si no cambia', async () => {
      prisma.donation.findUnique.mockResolvedValue({
        id: 'donation-1',
        shipId: 'ship-1',
        estado: 'PENDIENTE',
      });
      prisma.donation.update.mockResolvedValue({});

      await service.updateDonation('donation-1', input);

      expect(prisma.ship.findUnique).not.toHaveBeenCalled();
    });
  });
});
