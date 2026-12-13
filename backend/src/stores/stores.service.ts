import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { onDuplicate } from '../common/db-errors';
import { contains, Page } from '../common/list-query';
import { Rating } from '../ratings/rating.entity';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { AdminListStoresQuery, CreateStoreDto, ListStoresQuery } from './dto';
import { Store } from './store.entity';

const AVERAGE = '(SELECT AVG(r.value) FROM ratings r WHERE r.store_id = s.id)';
const SORT_COLUMNS = { name: 's.name', email: 's.email', address: 's.address', rating: 'rating', myRating: 'my_rating' };

interface StoreRow {
  id: number;
  name: string;
  email: string;
  address: string;
  rating: string | null;
  my_rating?: number | null;
}

@Injectable()
export class StoresService {
  constructor(
    @InjectRepository(Store) private readonly stores: Repository<Store>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
  ) {}

  async create(dto: CreateStoreDto) {
    if (dto.ownerId !== undefined) {
      const owner = await this.users.findOne({ where: { id: dto.ownerId }, relations: { store: true } });
      if (!owner || owner.role !== Role.STORE_OWNER) {
        throw new BadRequestException('Owner must be an existing user with the Store Owner role');
      }
      if (owner.store) throw new BadRequestException('This owner already has a store');
    }
    const store = await onDuplicate(
      this.stores.save(this.stores.create(dto)),
      'A store with this email, or for this owner, already exists',
    );
    return { id: store.id, name: store.name, email: store.email, address: store.address };
  }

  /** Store owners that can still be assigned to a new store. */
  async availableOwners() {
    return this.users
      .createQueryBuilder('u')
      .leftJoin('u.store', 's')
      .select(['u.id', 'u.name', 'u.email'])
      .where('u.role = :role AND s.id IS NULL', { role: Role.STORE_OWNER })
      .orderBy('u.name')
      .getMany();
  }

  async listForAdmin(query: AdminListStoresQuery) {
    const qb = this.baseQuery().addSelect('s.email', 'email');
    if (query.email) qb.andWhere('s.email ILIKE :email', { email: contains(query.email) });
    return this.paginate(qb, query, (row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      rating: row.rating === null ? null : Number(row.rating),
    }));
  }

  async listForUser(query: ListStoresQuery, userId: number) {
    const qb = this.baseQuery()
      .leftJoin(Rating, 'mine', 'mine.store_id = s.id AND mine.user_id = :userId', { userId })
      .addSelect('mine.value', 'my_rating');
    return this.paginate(qb, query, (row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      rating: row.rating === null ? null : Number(row.rating),
      myRating: row.my_rating ?? null,
    }));
  }

  /** Creates the user's rating for a store, or changes it if one exists. */
  async rate(storeId: number, userId: number, value: number) {
    if (!(await this.stores.existsBy({ id: storeId }))) throw new NotFoundException('Store not found');
    await this.ratings
      .createQueryBuilder()
      .insert()
      .values({ storeId, userId, value })
      .orUpdate(['value', 'updated_at'], ['user_id', 'store_id'])
      .execute();
    const average = await this.ratings.average('value', { storeId });
    return { storeId, myRating: value, rating: Number(average) };
  }

  private baseQuery(): SelectQueryBuilder<Store> {
    return this.stores
      .createQueryBuilder('s')
      .select('s.id', 'id')
      .addSelect('s.name', 'name')
      .addSelect('s.address', 'address')
      .addSelect(AVERAGE, 'rating');
  }

  private async paginate<T>(
    qb: SelectQueryBuilder<Store>,
    query: AdminListStoresQuery | ListStoresQuery,
    map: (row: StoreRow) => T,
  ): Promise<Page<T>> {
    if (query.name) qb.andWhere('s.name ILIKE :name', { name: contains(query.name) });
    if (query.address) qb.andWhere('s.address ILIKE :address', { address: contains(query.address) });

    const total = await qb.getCount();
    const rows = await qb
      .orderBy(SORT_COLUMNS[query.sortBy], query.order === 'desc' ? 'DESC' : 'ASC', 'NULLS LAST')
      .addOrderBy('s.id', 'ASC')
      .offset((query.page - 1) * query.limit)
      .limit(query.limit)
      .getRawMany<StoreRow>();

    return { items: rows.map(map), total, page: query.page, limit: query.limit };
  }
}
