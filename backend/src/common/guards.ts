import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { IS_PUBLIC, ROLES } from './decorators';

export const TOKEN_COOKIE = 'token';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true;

    const request = ctx.switchToHttp().getRequest<Request & { user?: unknown }>();
    const token = request.cookies?.[TOKEN_COOKIE];
    if (!token) throw new UnauthorizedException('Please log in');

    let payload: { sub: number; ver: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Your session has expired, please log in again');
    }

    // Read the user on each request so role and token revocation take effect immediately.
    const user = await this.users.findOneBy({ id: payload.sub });
    if (!user || user.tokenVersion !== payload.ver) {
      throw new UnauthorizedException('Your session has expired, please log in again');
    }
    request.user = { id: user.id, role: user.role };
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (!roles) return true;
    if (!roles.includes(ctx.switchToHttp().getRequest().user?.role)) {
      throw new ForbiddenException('You do not have access to this resource');
    }
    return true;
  }
}
