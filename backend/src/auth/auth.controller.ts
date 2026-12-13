import { BadRequestException, Body, Controller, Get, HttpCode, Patch, Post, Res, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { IsString, MaxLength } from 'class-validator';
import { CookieOptions, Response } from 'express';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Public } from '../common/decorators';
import { EmailField, PasswordField } from '../common/fields';
import { TOKEN_COOKIE } from '../common/guards';
import { env } from '../config/env';
import { SignupDto } from '../users/dto';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { BCRYPT_ROUNDS, toPublicUser, UsersService } from '../users/users.service';

class LoginDto {
  @EmailField() email: string;

  @IsString()
  @MaxLength(72)
  password: string;
}

class ChangePasswordDto {
  @IsString()
  @MaxLength(72)
  currentPassword: string;

  @PasswordField()
  newPassword: string;
}

const SESSION_MS = 8 * 60 * 60 * 1000;
const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: env.cookieSecure,
  path: '/',
});
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);
const AUTH_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  @Public()
  @Throttle(AUTH_LIMIT)
  @Post('signup')
  async signup(@Body() dto: SignupDto, @Res({ passthrough: true }) res: Response) {
    // Public sign-up can only ever create a normal user.
    const user = await this.usersService.create({ ...dto, role: Role.USER });
    await this.startSession(res, user.id, 0);
    return user;
  }

  @Public()
  @Throttle(AUTH_LIMIT)
  @HttpCode(200)
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.findWithPassword('LOWER(u.email) = :value', dto.email);
    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password');
    await this.startSession(res, user.id, user.tokenVersion);
    return toPublicUser(user);
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(TOKEN_COOKIE, cookieOptions());
  }

  @Get('me')
  async me(@CurrentUser() current: AuthUser) {
    return toPublicUser(await this.users.findOneByOrFail({ id: current.id }));
  }

  @Throttle(AUTH_LIMIT)
  @HttpCode(204)
  @Patch('password')
  async changePassword(
    @CurrentUser() current: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.findWithPassword('u.id = :value', current.id);
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    const tokenVersion = user.tokenVersion + 1;
    await this.users.update(user.id, {
      passwordHash: await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS),
      tokenVersion,
    });
    // Other sessions are now invalid; keep this one signed in.
    await this.startSession(res, user.id, tokenVersion);
  }

  private findWithPassword(where: string, value: string | number) {
    return this.users.createQueryBuilder('u').addSelect('u.passwordHash').where(where, { value }).getOne();
  }

  private async startSession(res: Response, userId: number, version: number) {
    const token = await this.jwt.signAsync({ sub: userId, ver: version });
    res.cookie(TOKEN_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_MS });
  }
}
