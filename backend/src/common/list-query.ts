import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PageQuery {
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}

export class TextFilter {
  @IsOptional()
  @IsString()
  @MaxLength(400)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  address?: string;
}

/** Case-insensitive "contains" pattern with LIKE wildcards in user input escaped. */
export const contains = (value: string) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
