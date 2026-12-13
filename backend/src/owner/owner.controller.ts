import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsIn, IsOptional } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { PageQuery } from '../common/list-query';
import { Rating } from '../ratings/rating.entity';
import { Store } from '../stores/store.entity';
import { Role } from '../users/role.enum';

const SORT_COLUMNS = { name: 'u.name', email: 'u.email', address: 'u.address', rating: 'r.value', date: 'r.updatedAt' };

class RatersQuery extends PageQuery {
  @IsOptional()
  @IsIn(Object.keys(SORT_COLUMNS))
  sortBy: keyof typeof SORT_COLUMNS = 'name';
}

@Roles(Role.STORE_OWNER)
@Controller('owner')
export class OwnerController {
  constructor(
    @InjectRepository(Store) private readonly stores: Repository<Store>,
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
  ) {}

  /** The store is derived from the signed-in owner, never from client input. */
  @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthUser, @Query() query: RatersQuery) {
    const { page, limit } = query;
    const store = await this.stores.findOneBy({ ownerId: user.id });
    if (!store) return { store: null, averageRating: null, raters: { items: [], total: 0, page, limit } };

    const [ratings, total] = await this.ratings
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.user', 'u')
      .where('r.storeId = :storeId', { storeId: store.id })
      .orderBy(SORT_COLUMNS[query.sortBy], query.order === 'desc' ? 'DESC' : 'ASC')
      .addOrderBy('r.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const average = await this.ratings.average('value', { storeId: store.id });

    return {
      store: { id: store.id, name: store.name },
      averageRating: average === null ? null : Number(average),
      raters: {
        items: ratings.map((r) => ({
          userId: r.userId,
          name: r.user!.name,
          email: r.user!.email,
          address: r.user!.address,
          rating: r.value,
          date: r.updatedAt,
        })),
        total,
        page,
        limit,
      },
    };
  }
}
