import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { onDuplicate } from '../common/db-errors';
import { contains, Page } from '../common/list-query';
import { Rating } from '../ratings/rating.entity';
import { ListUsersQuery } from './dto';
import { Role } from './role.enum';
import { User } from './user.entity';

export const BCRYPT_ROUNDS = 12;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  address: string;
  role: Role;
}

export const toPublicUser = ({ id, name, email, address, role }: User): PublicUser => ({ id, name, email, address, role });

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
  ) {}

  async create(data: { name: string; email: string; password: string; address: string; role: Role }): Promise<PublicUser> {
    const { password, ...rest } = data;
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await onDuplicate(
      this.users.save(this.users.create({ ...rest, passwordHash })),
      'An account with this email already exists',
    );
    return toPublicUser(user);
  }

  async list(query: ListUsersQuery): Promise<Page<PublicUser>> {
    const qb = this.users.createQueryBuilder('u');
    for (const field of ['name', 'email', 'address'] as const) {
      const value = query[field];
      if (value) qb.andWhere(`u.${field} ILIKE :${field}`, { [field]: contains(value) });
    }
    if (query.role) qb.andWhere('u.role = :role', { role: query.role });

    const direction = query.order === 'desc' ? 'DESC' : 'ASC';
    const [users, total] = await qb
      .orderBy(`u.${query.sortBy}`, direction)
      .addOrderBy('u.id', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return { items: users.map(toPublicUser), total, page: query.page, limit: query.limit };
  }

  /** Full details; store owners also get their store and its average rating. */
  async detail(id: number) {
    const user = await this.users.findOne({ where: { id }, relations: { store: true } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== Role.STORE_OWNER) return toPublicUser(user);

    const rating = user.store ? await this.ratings.average('value', { storeId: user.store.id }) : null;
    return {
      ...toPublicUser(user),
      store: user.store ? { id: user.store.id, name: user.store.name } : null,
      rating: rating === null ? null : Number(rating),
    };
  }
}
