import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { IntersectionType } from '@nestjs/mapped-types';
import { AccountNameField, AddressField, EmailField, NameField, PasswordField } from '../common/fields';
import { PageQuery, TextFilter } from '../common/list-query';
import { Role } from './role.enum';

export class SignupDto {
  @AccountNameField() name: string;
  @EmailField() email: string;
  @AddressField() address: string;
  @PasswordField() password: string;
}

export class CreateUserDto {
  @NameField() name: string;
  @EmailField() email: string;
  @AddressField() address: string;
  @PasswordField() password: string;

  @IsEnum(Role)
  role: Role;
}

export class ListUsersQuery extends IntersectionType(PageQuery, TextFilter) {
  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsIn(['name', 'email', 'address', 'role'])
  sortBy: 'name' | 'email' | 'address' | 'role' = 'name';
}
