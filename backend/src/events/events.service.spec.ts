import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventsService } from './events.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: {
    event: {
      create: jest.Mock;
      update: jest.Mock;
      findUnique: jest.Mock;
      findMany: jest.Mock;
    };
    design: { create: jest.Mock };
    user: { findMany: jest.Mock };
  };
  let notificationsService: { create: jest.Mock; createMany: jest.Mock };

  beforeEach(async () => {
    prisma = {
      event: {
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      design: { create: jest.fn() },
      user: { findMany: jest.fn().mockResolvedValue([]) },
    };
    notificationsService = { create: jest.fn(), createMany: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  describe('create', () => {
    const validInput = {
      nombre: 'Torneo de verano',
      fechaInicio: '2026-08-01T00:00:00.000Z',
      fechaFin: '2026-08-15T00:00:00.000Z',
    };

    it('crea el evento con las fechas correctas', async () => {
      prisma.event.create.mockResolvedValue({ id: 'event-1', ...validInput });

      const result = await service.create(validInput);

      expect(prisma.event.create).toHaveBeenCalledWith({
        data: {
          nombre: 'Torneo de verano',
          fechaInicio: new Date(validInput.fechaInicio),
          fechaFin: new Date(validInput.fechaFin),
        },
      });
      expect(result.id).toBe('event-1');
    });

    it('permite crear un evento sin fechaFin', async () => {
      prisma.event.create.mockResolvedValue({ id: 'event-1' });

      await service.create({ ...validInput, fechaFin: undefined });

      expect(prisma.event.create).toHaveBeenCalledWith({
        data: {
          nombre: 'Torneo de verano',
          fechaInicio: new Date(validInput.fechaInicio),
          fechaFin: undefined,
        },
      });
    });

    it('rechaza si el nombre está vacío', async () => {
      await expect(
        service.create({ ...validInput, nombre: '  ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });

    it('rechaza una fechaInicio inválida', async () => {
      await expect(
        service.create({ ...validInput, fechaInicio: 'no-es-una-fecha' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });

    it('rechaza una fechaFin inválida', async () => {
      await expect(
        service.create({ ...validInput, fechaFin: 'no-es-una-fecha' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });

    it('rechaza si fechaFin es anterior a fechaInicio', async () => {
      await expect(
        service.create({
          ...validInput,
          fechaInicio: '2026-08-15T00:00:00.000Z',
          fechaFin: '2026-08-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const validInput = {
      nombre: 'Torneo de verano (editado)',
      fechaInicio: '2026-08-02T00:00:00.000Z',
      fechaFin: '2026-08-16T00:00:00.000Z',
    };

    it('actualiza nombre y fechas del evento existente', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });
      prisma.event.update.mockResolvedValue({ id: 'event-1', ...validInput });

      const result = await service.update('event-1', validInput);

      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'event-1' },
        data: {
          nombre: 'Torneo de verano (editado)',
          fechaInicio: new Date(validInput.fechaInicio),
          fechaFin: new Date(validInput.fechaFin),
        },
      });
      expect(result.id).toBe('event-1');
    });

    it('permite limpiar fechaFin pasando undefined', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });
      prisma.event.update.mockResolvedValue({ id: 'event-1' });

      await service.update('event-1', { ...validInput, fechaFin: undefined });

      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'event-1' },
        data: {
          nombre: 'Torneo de verano (editado)',
          fechaInicio: new Date(validInput.fechaInicio),
          fechaFin: null,
        },
      });
    });

    it('rechaza si el evento no existe', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(service.update('no-existe', validInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.event.update).not.toHaveBeenCalled();
    });

    it('rechaza si fechaFin queda antes de fechaInicio', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });

      await expect(
        service.update('event-1', {
          ...validInput,
          fechaInicio: '2026-08-15T00:00:00.000Z',
          fechaFin: '2026-08-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.update).not.toHaveBeenCalled();
    });
  });

  describe('createDesign', () => {
    it('crea el diseño asociado al evento existente', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });
      prisma.design.create.mockResolvedValue({
        id: 'design-1',
        eventId: 'event-1',
        nombre: 'Skin dorado',
      });

      const result = await service.createDesign('event-1', {
        nombre: 'Skin dorado',
      });

      expect(prisma.design.create).toHaveBeenCalledWith({
        data: {
          eventId: 'event-1',
          nombre: 'Skin dorado',
          imagenUrl: undefined,
        },
      });
      expect(result.eventId).toBe('event-1');
    });

    it('persiste imagenUrl cuando se sube una imagen', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });
      prisma.design.create.mockResolvedValue({
        id: 'design-1',
        eventId: 'event-1',
        nombre: 'Skin dorado',
        imagenUrl: 'https://res.cloudinary.com/demo/image/upload/diseno.jpg',
      });

      const result = await service.createDesign('event-1', {
        nombre: 'Skin dorado',
        imagenUrl: 'https://res.cloudinary.com/demo/image/upload/diseno.jpg',
      });

      expect(prisma.design.create).toHaveBeenCalledWith({
        data: {
          eventId: 'event-1',
          nombre: 'Skin dorado',
          imagenUrl: 'https://res.cloudinary.com/demo/image/upload/diseno.jpg',
        },
      });
      expect(result.imagenUrl).toBe(
        'https://res.cloudinary.com/demo/image/upload/diseno.jpg',
      );
    });

    it('rechaza si el evento no existe', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(
        service.createDesign('no-existe', { nombre: 'Skin dorado' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.design.create).not.toHaveBeenCalled();
    });

    it('rechaza si el nombre del diseño está vacío', async () => {
      await expect(
        service.createDesign('event-1', { nombre: '' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.event.findUnique).not.toHaveBeenCalled();
      expect(prisma.design.create).not.toHaveBeenCalled();
    });

    it('crea una notificación DISENO_DISPONIBLE para cada jugador APROBADO', async () => {
      prisma.event.findUnique.mockResolvedValue({ id: 'event-1' });
      prisma.design.create.mockResolvedValue({
        id: 'design-1',
        eventId: 'event-1',
        nombre: 'Skin dorado',
      });
      prisma.user.findMany.mockResolvedValue([
        { id: 'jugador-1' },
        { id: 'jugador-2' },
      ]);

      await service.createDesign('event-1', { nombre: 'Skin dorado' });

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { estado: 'APROBADO' },
        select: { id: true },
      });
      expect(notificationsService.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          userId: 'jugador-1',
          tipo: 'DISENO_DISPONIBLE',
        }),
        expect.objectContaining({
          userId: 'jugador-2',
          tipo: 'DISENO_DISPONIBLE',
        }),
      ]);
    });
  });

  describe('findAll', () => {
    it('trae los eventos con sus diseños agrupados', async () => {
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-1',
          nombre: 'Torneo de verano',
          fechaInicio: new Date(Date.now() - 60 * 60 * 1000),
          fechaFin: null,
          designs: [
            { id: 'design-1', nombre: 'Skin dorado' },
            { id: 'design-2', nombre: 'Skin plateado' },
          ],
        },
      ]);

      const result = await service.findAll();

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        include: { designs: true },
        orderBy: { fechaInicio: 'desc' },
      });
      expect(result[0].designs).toHaveLength(2);
    });

    it('calcula estado PROXIMAMENTE si todavía no llegó fechaInicio', async () => {
      const enUnaHora = new Date(Date.now() + 60 * 60 * 1000);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-1',
          nombre: 'Evento futuro',
          fechaInicio: enUnaHora,
          fechaFin: null,
          designs: [],
        },
      ]);

      const result = await service.findAll();

      expect(result[0].estado).toBe('PROXIMAMENTE');
    });

    it('calcula estado EN_CURSO si ya empezó y no terminó (o no tiene fechaFin)', async () => {
      const haceUnaHora = new Date(Date.now() - 60 * 60 * 1000);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-1',
          nombre: 'Evento en curso',
          fechaInicio: haceUnaHora,
          fechaFin: null,
          designs: [],
        },
      ]);

      const result = await service.findAll();

      expect(result[0].estado).toBe('EN_CURSO');
    });

    it('calcula estado FINALIZADO si ya pasó la fechaFin', async () => {
      const haceUnaSemana = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const haceUnDia = new Date(Date.now() - 24 * 60 * 60 * 1000);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-1',
          nombre: 'Evento pasado',
          fechaInicio: haceUnaSemana,
          fechaFin: haceUnDia,
          designs: [],
        },
      ]);

      const result = await service.findAll(true);

      expect(result[0].estado).toBe('FINALIZADO');
    });

    it('sin incluirFinalizados, excluye los eventos FINALIZADO del listado', async () => {
      const haceUnaSemana = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const haceUnDia = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const enUnaHora = new Date(Date.now() + 60 * 60 * 1000);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-finalizado',
          nombre: 'Evento pasado',
          fechaInicio: haceUnaSemana,
          fechaFin: haceUnDia,
          designs: [],
        },
        {
          id: 'event-proximo',
          nombre: 'Evento futuro',
          fechaInicio: enUnaHora,
          fechaFin: null,
          designs: [],
        },
      ]);

      const result = await service.findAll();

      expect(result.map((event) => event.id)).toEqual(['event-proximo']);
    });

    it('con incluirFinalizados=true, incluye también los eventos FINALIZADO', async () => {
      const haceUnaSemana = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const haceUnDia = new Date(Date.now() - 24 * 60 * 60 * 1000);
      prisma.event.findMany.mockResolvedValue([
        {
          id: 'event-finalizado',
          nombre: 'Evento pasado',
          fechaInicio: haceUnaSemana,
          fechaFin: haceUnDia,
          designs: [],
        },
      ]);

      const result = await service.findAll(true);

      expect(result.map((event) => event.id)).toEqual(['event-finalizado']);
    });
  });
});
