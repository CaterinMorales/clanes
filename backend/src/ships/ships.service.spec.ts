import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ShipsService } from './ships.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ShipsService', () => {
  let service: ShipsService;
  let prisma: {
    ship: {
      findMany: jest.Mock;
      createManyAndReturn: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    designWinner: { findFirst: jest.Mock };
    designQueueEntry: { findFirst: jest.Mock };
    designWinClaim: { findFirst: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      ship: {
        findMany: jest.fn(),
        createManyAndReturn: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      designWinner: { findFirst: jest.fn() },
      designQueueEntry: { findFirst: jest.fn() },
      designWinClaim: { findFirst: jest.fn() },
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
          idCuenta: '1001',
          nombre: 'El Halcón',
        },
      ]);

      const result = await service.createMany('user-1', [
        { idCuenta: '1001', nombre: 'El Halcón' },
      ]);

      expect(prisma.ship.createManyAndReturn).toHaveBeenCalledWith({
        data: [{ userId: 'user-1', idCuenta: '1001', nombre: 'El Halcón' }],
      });
      expect(result).toHaveLength(1);
    });

    it('crea varios barcos en una sola llamada', async () => {
      prisma.ship.findMany.mockResolvedValue([]);
      prisma.ship.createManyAndReturn.mockResolvedValue([
        {
          id: 'ship-1',
          userId: 'user-1',
          idCuenta: '1001',
          nombre: 'El Halcón',
        },
        {
          id: 'ship-2',
          userId: 'user-1',
          idCuenta: '1002',
          nombre: 'La Perla Negra',
        },
      ]);

      const result = await service.createMany('user-1', [
        { idCuenta: '1001', nombre: 'El Halcón' },
        { idCuenta: '1002', nombre: 'La Perla Negra' },
      ]);

      expect(result).toHaveLength(2);
      expect(prisma.ship.createManyAndReturn).toHaveBeenCalledWith({
        data: [
          { userId: 'user-1', idCuenta: '1001', nombre: 'El Halcón' },
          { userId: 'user-1', idCuenta: '1002', nombre: 'La Perla Negra' },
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
          { idCuenta: '1001', nombre: 'Barco A' },
          { idCuenta: '1001', nombre: 'Barco B' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('rechaza ID de cuenta que ya existe en la base', async () => {
      prisma.ship.findMany.mockResolvedValue([{ idCuenta: '1001' }]);

      await expect(
        service.createMany('user-1', [
          { idCuenta: '1001', nombre: 'El Halcón' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.createManyAndReturn).not.toHaveBeenCalled();
    });

    it('rechaza un idCuenta no numérico', async () => {
      await expect(
        service.createMany('user-1', [
          { idCuenta: 'cuenta-abc', nombre: 'El Halcón' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('rechaza un idCuenta de más de 15 dígitos', async () => {
      await expect(
        service.createMany('user-1', [
          { idCuenta: '1234567890123456', nombre: 'El Halcón' },
        ]),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.findMany).not.toHaveBeenCalled();
    });

    it('acepta un idCuenta numérico de exactamente 15 dígitos', async () => {
      const idCuenta = '123456789012345';
      prisma.ship.findMany.mockResolvedValue([]);
      prisma.ship.createManyAndReturn.mockResolvedValue([
        { id: 'ship-1', userId: 'user-1', idCuenta, nombre: 'El Halcón' },
      ]);

      const result = await service.createMany('user-1', [
        { idCuenta, nombre: 'El Halcón' },
      ]);

      expect(result).toHaveLength(1);
    });
  });

  describe('findPlayers', () => {
    it('devuelve una fila por barco, de jugadores APROBADOS o DESACTIVADOS, sin exponer el nombre del jugador', async () => {
      prisma.ship.findMany.mockResolvedValue([
        {
          id: 'ship-1',
          userId: 'user-1',
          idCuenta: 'cuenta-1',
          nombre: 'El Halcón',
          nivelMapa: 12,
          fullCanones: true,
          fullMastiles: false,
          fullCubiertasOro: true,
          fullCubiertasPerlas: false,
          imagenUrl: 'https://res.cloudinary.com/demo/image/upload/barco.jpg',
          user: { estado: 'APROBADO', rol: 'JUGADOR' },
        },
      ]);

      const result = await service.findPlayers();

      expect(prisma.ship.findMany).toHaveBeenCalledWith({
        where: { user: { estado: { in: ['APROBADO', 'DESACTIVADO'] } } },
        include: { user: { select: { estado: true, rol: true } } },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual([
        {
          id: 'ship-1',
          userId: 'user-1',
          idCuenta: 'cuenta-1',
          nombreBarco: 'El Halcón',
          nivelMapa: 12,
          fullCanones: true,
          fullMastiles: false,
          fullCubiertasOro: true,
          fullCubiertasPerlas: false,
          imagenUrl: 'https://res.cloudinary.com/demo/image/upload/barco.jpg',
          estadoUsuario: 'APROBADO',
          rolUsuario: 'JUGADOR',
        },
      ]);
    });

    it('incluye a jugadores DESACTIVADOS, exponiendo su estadoUsuario', async () => {
      prisma.ship.findMany.mockResolvedValue([
        {
          id: 'ship-2',
          userId: 'user-2',
          idCuenta: 'cuenta-2',
          nombre: 'La Perla Negra',
          nivelMapa: 5,
          fullCanones: false,
          fullMastiles: false,
          fullCubiertasOro: false,
          fullCubiertasPerlas: false,
          user: { estado: 'DESACTIVADO', rol: 'JUGADOR' },
        },
      ]);

      const result = await service.findPlayers();

      expect(result[0].estadoUsuario).toBe('DESACTIVADO');
    });
  });

  describe('findMine', () => {
    it('filtra estrictamente por el userId indicado, sin filtrar por estado del usuario', async () => {
      prisma.ship.findMany.mockResolvedValue([]);

      await service.findMine('user-1');

      expect(prisma.ship.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('devuelve los barcos del usuario con todos sus campos de estado', async () => {
      prisma.ship.findMany.mockResolvedValue([
        {
          id: 'ship-1',
          idCuenta: 'cuenta-1',
          nombre: 'El Halcón',
          nivelMapa: 12,
          fullCanones: true,
          fullMastiles: false,
          fullCubiertasOro: true,
          fullCubiertasPerlas: false,
          imagenUrl: null,
        },
      ]);

      const result = await service.findMine('user-1');

      expect(result).toEqual([
        {
          id: 'ship-1',
          idCuenta: 'cuenta-1',
          nombreBarco: 'El Halcón',
          nivelMapa: 12,
          fullCanones: true,
          fullMastiles: false,
          fullCubiertasOro: true,
          fullCubiertasPerlas: false,
          imagenUrl: null,
        },
      ]);
    });
  });

  describe('updateShip', () => {
    it('actualiza nivelMapa y los checks de un barco existente', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.update.mockResolvedValue({
        id: 'ship-1',
        nivelMapa: 20,
        fullCanones: true,
        fullMastiles: true,
      });

      const result = await service.updateShip('ship-1', {
        nivelMapa: 20,
        fullCanones: true,
        fullMastiles: true,
      });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: {
          nivelMapa: 20,
          fullCanones: true,
          fullMastiles: true,
          fullCubiertasOro: undefined,
          fullCubiertasPerlas: undefined,
        },
      });
      expect(result.nivelMapa).toBe(20);
    });

    it('actualiza fullCubiertasOro y fullCubiertasPerlas de un barco existente', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.update.mockResolvedValue({
        id: 'ship-1',
        fullCubiertasOro: true,
        fullCubiertasPerlas: true,
      });

      const result = await service.updateShip('ship-1', {
        fullCubiertasOro: true,
        fullCubiertasPerlas: true,
      });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: {
          nivelMapa: undefined,
          fullCanones: undefined,
          fullMastiles: undefined,
          fullCubiertasOro: true,
          fullCubiertasPerlas: true,
        },
      });
      expect(result.fullCubiertasOro).toBe(true);
      expect(result.fullCubiertasPerlas).toBe(true);
    });

    it('lanza NotFoundException si el barco no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(
        service.updateShip('no-existe', { nivelMapa: 5 }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('actualiza el nombre de un barco existente', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.update.mockResolvedValue({
        id: 'ship-1',
        nombre: 'Nuevo nombre',
      });

      const result = await service.updateShip('ship-1', {
        nombre: 'Nuevo nombre',
      });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: {
          nombre: 'Nuevo nombre',
          nivelMapa: undefined,
          fullCanones: undefined,
          fullMastiles: undefined,
          fullCubiertasOro: undefined,
          fullCubiertasPerlas: undefined,
        },
      });
      expect(result.nombre).toBe('Nuevo nombre');
    });

    it('recorta espacios en el nombre indicado', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.update.mockResolvedValue({ id: 'ship-1' });

      await service.updateShip('ship-1', { nombre: '  Con espacios  ' });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: {
          nombre: 'Con espacios',
          nivelMapa: undefined,
          fullCanones: undefined,
          fullMastiles: undefined,
          fullCubiertasOro: undefined,
          fullCubiertasPerlas: undefined,
        },
      });
    });

    it('rechaza si el nombre indicado está vacío', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });

      await expect(
        service.updateShip('ship-1', { nombre: '   ' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('actualiza el idCuenta de un barco existente cuando el valor es válido y único', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.findFirst.mockResolvedValue(null);
      prisma.ship.update.mockResolvedValue({
        id: 'ship-1',
        idCuenta: '123456789',
      });

      const result = await service.updateShip('ship-1', {
        idCuenta: '123456789',
      });

      expect(prisma.ship.findFirst).toHaveBeenCalledWith({
        where: { idCuenta: '123456789', NOT: { id: 'ship-1' } },
      });
      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: {
          idCuenta: '123456789',
          nombre: undefined,
          nivelMapa: undefined,
          fullCanones: undefined,
          fullMastiles: undefined,
          fullCubiertasOro: undefined,
          fullCubiertasPerlas: undefined,
        },
      });
      expect(result.idCuenta).toBe('123456789');
    });

    it('rechaza un idCuenta no numérico al editar', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });

      await expect(
        service.updateShip('ship-1', { idCuenta: 'abc123' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.findFirst).not.toHaveBeenCalled();
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('rechaza un idCuenta de más de 15 dígitos al editar', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });

      await expect(
        service.updateShip('ship-1', { idCuenta: '1234567890123456' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('rechaza con un error controlado si el idCuenta ya pertenece a otro barco', async () => {
      prisma.ship.findUnique.mockResolvedValue({ id: 'ship-1' });
      prisma.ship.findFirst.mockResolvedValue({ id: 'ship-2' });

      await expect(
        service.updateShip('ship-1', { idCuenta: '999999999' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });
  });

  describe('updateMine', () => {
    it('actualiza nombre e idCuenta de un barco propio', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.ship.findFirst.mockResolvedValue(null);
      prisma.ship.update.mockResolvedValue({
        id: 'ship-1',
        nombre: 'Nuevo nombre',
        idCuenta: '123456789',
      });

      const result = await service.updateMine('user-1', 'ship-1', {
        nombre: 'Nuevo nombre',
        idCuenta: '123456789',
      });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: expect.objectContaining({
          nombre: 'Nuevo nombre',
          idCuenta: '123456789',
        }),
      });
      expect(result.nombre).toBe('Nuevo nombre');
    });

    it('rechaza si el barco no pertenece al usuario', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });

      await expect(
        service.updateMine('user-2', 'ship-1', { nombre: 'Hack' }),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('ignora campos admin-only (nivelMapa/full*) aunque vengan en el body', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.ship.update.mockResolvedValue({ id: 'ship-1' });

      await service.updateMine('user-1', 'ship-1', {
        nombre: 'Nombre válido',
        // @ts-expect-error -- simula un body con campos extra no declarados en el DTO
        nivelMapa: 999,
        fullCanones: true,
      });

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: expect.objectContaining({
          nivelMapa: undefined,
          fullCanones: undefined,
        }),
      });
    });

    it('rechaza si el barco no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(
        service.updateMine('user-1', 'no-existe', { nombre: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeMine', () => {
    it('borra el barco si no tiene DesignWinner/DesignQueueEntry/reclamo pendiente asociados', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.designWinner.findFirst.mockResolvedValue(null);
      prisma.designQueueEntry.findFirst.mockResolvedValue(null);
      prisma.designWinClaim.findFirst.mockResolvedValue(null);

      await service.removeMine('user-1', 'ship-1');

      expect(prisma.ship.delete).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
      });
    });

    it('rechaza con el mensaje esperado si el barco ya ganó un diseño', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.designWinner.findFirst.mockResolvedValue({ id: 'winner-1' });
      prisma.designQueueEntry.findFirst.mockResolvedValue(null);
      prisma.designWinClaim.findFirst.mockResolvedValue(null);

      await expect(service.removeMine('user-1', 'ship-1')).rejects.toThrow(
        'Esta cuenta ya tiene registros asociados a un diseño. Comunicate con un administrador para eliminarla.',
      );
      expect(prisma.ship.delete).not.toHaveBeenCalled();
    });

    it('rechaza si el barco está en una cola de turnos', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.designWinner.findFirst.mockResolvedValue(null);
      prisma.designQueueEntry.findFirst.mockResolvedValue({ id: 'entry-1' });
      prisma.designWinClaim.findFirst.mockResolvedValue(null);

      await expect(service.removeMine('user-1', 'ship-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.ship.delete).not.toHaveBeenCalled();
    });

    it('rechaza si el barco tiene un reclamo de victoria pendiente', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.designWinner.findFirst.mockResolvedValue(null);
      prisma.designQueueEntry.findFirst.mockResolvedValue(null);
      prisma.designWinClaim.findFirst.mockResolvedValue({ id: 'claim-1' });

      await expect(service.removeMine('user-1', 'ship-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.ship.delete).not.toHaveBeenCalled();
    });

    it('rechaza si el barco no pertenece al usuario', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });

      await expect(service.removeMine('user-2', 'ship-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.ship.delete).not.toHaveBeenCalled();
    });

    it('rechaza si el barco no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(service.removeMine('user-1', 'no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateMyImage', () => {
    const imagenUrl = 'https://res.cloudinary.com/demo/image/upload/barco.jpg';

    it('actualiza la imagen del barco propio', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });
      prisma.ship.update.mockResolvedValue({ id: 'ship-1', imagenUrl });

      const result = await service.updateMyImage('user-1', 'ship-1', imagenUrl);

      expect(prisma.ship.update).toHaveBeenCalledWith({
        where: { id: 'ship-1' },
        data: { imagenUrl },
      });
      expect(result.imagenUrl).toBe(imagenUrl);
    });

    it('rechaza si el barco no pertenece al usuario', async () => {
      prisma.ship.findUnique.mockResolvedValue({
        id: 'ship-1',
        userId: 'user-1',
      });

      await expect(
        service.updateMyImage('user-2', 'ship-1', imagenUrl),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });

    it('rechaza si el barco no existe', async () => {
      prisma.ship.findUnique.mockResolvedValue(null);

      await expect(
        service.updateMyImage('user-1', 'no-existe', imagenUrl),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.ship.update).not.toHaveBeenCalled();
    });
  });
});
