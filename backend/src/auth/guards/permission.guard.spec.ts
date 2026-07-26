import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionGuard } from './permission.guard';
import { PrismaService } from '../../prisma/prisma.service';

function createContext(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('PermissionGuard', () => {
  let reflector: Reflector;
  let prisma: { rolePermission: { findFirst: jest.Mock } };
  let guard: PermissionGuard;

  beforeEach(() => {
    reflector = new Reflector();
    prisma = { rolePermission: { findFirst: jest.fn() } };
    guard = new PermissionGuard(reflector, prisma as unknown as PrismaService);
  });

  it('permite el acceso si el endpoint no exige ningún permiso', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

    const context = createContext({ rol: 'JUGADOR' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('permite siempre el acceso a un SUPER_ADMIN, sin consultar la base', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue('donaciones.aprobar');

    const context = createContext({ rol: 'SUPER_ADMIN' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(prisma.rolePermission.findFirst).not.toHaveBeenCalled();
  });

  it('permite el acceso si el rol tiene el permiso habilitado en RolePermission', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue('donaciones.aprobar');
    prisma.rolePermission.findFirst.mockResolvedValue({ id: 'rp-1' });

    const context = createContext({ rol: 'ADMIN' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(prisma.rolePermission.findFirst).toHaveBeenCalledWith({
      where: {
        role: 'ADMIN',
        permission: { clave: 'donaciones.aprobar' },
      },
    });
  });

  it('rechaza con 403 si el rol no tiene el permiso habilitado', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue('donaciones.aprobar');
    prisma.rolePermission.findFirst.mockResolvedValue(null);

    const context = createContext({ rol: 'JUGADOR' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
