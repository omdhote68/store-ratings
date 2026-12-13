import { IntersectionType } from '@nestjs/mapped-types';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { AddressField, EmailField, NameField } from '../common/fields';
import { PageQuery, TextFilter } from '../common/list-query';

export class CreateStoreDto {
  @NameField() name: string;
  @EmailField() email: string;
  @AddressField() address: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  ownerId?: number;
}

export class AdminListStoresQuery extends IntersectionType(PageQuery, TextFilter) {
  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsIn(['name', 'email', 'address', 'rating'])
  sortBy: 'name' | 'email' | 'address' | 'rating' = 'name';
}

export class ListStoresQuery extends IntersectionType(PageQuery, TextFilter) {
  @IsOptional()
  @IsIn(['name', 'address', 'rating', 'myRating'])
  sortBy: 'name' | 'address' | 'rating' | 'myRating' = 'name';
}

export class RateStoreDto {
  @IsInt({ message: 'Rating must be a whole number' })
  @Min(1)
  @Max(5)
  value: number;
}
