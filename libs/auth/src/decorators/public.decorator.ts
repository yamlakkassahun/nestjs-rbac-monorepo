import { SetMetadata } from '@nestjs/common';
import { IS_PUBLIC_KEY } from '../constants';

// Marks a route as not requiring authentication at all.
// Usage: @Public() above a controller method (e.g. login, register).
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
