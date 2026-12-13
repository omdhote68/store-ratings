import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { Rating } from '../ratings/rating.entity';
import { AdminListStoresQuery, CreateStoreDto } from '../stores/dto';
import { Store } from '../stores/store.entity';
import { StoresService } from '../stores/stores.service';
import { CreateUserDto, ListUsersQuery } from '../users/dto';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly storesService: StoresService,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Store) private readonly stores: Repository<Store>,
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
  ) {}

  @Get('stats')
  async stats() {
    const [users, stores, ratings] = await Promise.all([this.users.count(), this.stores.count(), this.ratings.count()]);
    return { users, stores, ratings };
  }

  @Get('users')
  listUsers(@Query() query: ListUsersQuery) {
    return this.usersService.list(query);
  }

  @Get('users/:id')
  userDetail(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.detail(id);
  }

  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get('stores')
  listStores(@Query() query: AdminListStoresQuery) {
    return this.storesService.listForAdmin(query);
  }

  @Post('stores')
  createStore(@Body() dto: CreateStoreDto) {
    return this.storesService.create(dto);
  }

  @Get('owners/available')
  availableOwners() {
    return this.storesService.availableOwners();
  }
}
