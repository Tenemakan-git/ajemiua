import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { AuthenticatedUser } from 'src/auth/types/authenticated-user';

export interface RequestContext {
  user?: AuthenticatedUser;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
}

@Injectable()
export class RequestContextService {
  private readonly storage = new AsyncLocalStorage<RequestContext>();

  run<T>(context: RequestContext, fn: () => T): T {
    return this.storage.run(context, fn);
  }

  getContext(): RequestContext | undefined {
    return this.storage.getStore();
  }

  getUser(): AuthenticatedUser | undefined {
    return this.storage.getStore()?.user;
  }

  getUserId(): number | undefined {
    return this.storage.getStore()?.user?.id;
  }

  getPermissions(): string[] {
    return this.storage.getStore()?.user?.permissions ?? [];
  }

  hasPermission(permission: string): boolean {
    return this.getPermissions().includes(permission);
  }

  getIp(): string | undefined {
    return this.storage.getStore()?.ip;
  }

  getUserAgent(): string | undefined {
    return this.storage.getStore()?.userAgent;
  }
}
