import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ApprovedGuard } from './approved.guard';

function createContext(user: unknown): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('ApprovedGuard', () => {
  const guard = new ApprovedGuard();

  it('permite el acceso si el usuario está APROBADO', () => {
    const context = createContext({ estado: 'APROBADO' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rechaza con 403 si el usuario está PENDIENTE', () => {
    const context = createContext({ estado: 'PENDIENTE' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rechaza con 403 si el usuario está DESACTIVADO', () => {
    const context = createContext({ estado: 'DESACTIVADO' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rechaza con 403 si no hay usuario en el request', () => {
    const context = createContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
