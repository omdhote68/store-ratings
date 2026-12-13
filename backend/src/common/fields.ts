import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

const trim = Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export const NameField = () =>
  applyDecorators(trim, IsString(), Length(20, 60, { message: 'Name must be 20 to 60 characters' }));

export const AccountNameField = () => applyDecorators(trim, IsString(), MinLength(1, { message: 'Name is required' }));

export const AddressField = () =>
  applyDecorators(
    trim,
    IsString(),
    MinLength(1, { message: 'Address is required' }),
    MaxLength(400, { message: 'Address must be at most 400 characters' }),
  );

export const EmailField = () =>
  applyDecorators(
    Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)),
    IsEmail({}, { message: 'Enter a valid email address' }),
    MaxLength(254),
  );

export const PasswordField = () =>
  applyDecorators(
    IsString(),
    Length(8, 16, { message: 'Password must be 8 to 16 characters' }),
    Matches(/[A-Z]/, { message: 'Password must include an uppercase letter' }),
    Matches(/[^A-Za-z0-9\s]/, { message: 'Password must include a special character' }),
  );
