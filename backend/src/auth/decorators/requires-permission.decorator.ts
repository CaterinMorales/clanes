import { SetMetadata } from '@nestjs/common';

export const PERMISSION_KEY = 'permission';
export const RequiresPermission = (clave: string) =>
  SetMetadata(PERMISSION_KEY, clave);
