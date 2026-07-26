import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function createContext(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('permite el acceso si la ruta no exige ningún rol específico', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);

    const context = createContext({ rol: 'JUGADOR' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('permite el acceso si el usuario tiene el rol requerido', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN']);

    const context = createContext({ rol: 'ADMIN' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rechaza con 403 si el usuario no tiene el rol requerido', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN']);

    const context = createContext({ rol: 'JUGADOR' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('permite a un SUPER_ADMIN pasar un guard que exige Role.ADMIN', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN']);

    const context = createContext({ rol: 'SUPER_ADMIN' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rechaza a un ADMIN normal en un guard exclusivo de Role.SUPER_ADMIN', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['SUPER_ADMIN']);

    const context = createContext({ rol: 'ADMIN' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
