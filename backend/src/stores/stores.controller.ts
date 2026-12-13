import { Body, Controller, Get, Param, ParseIntPipe, Put, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { Role } from '../users/role.enum';
import { ListStoresQuery, RateStoreDto } from './dto';
import { StoresService } from './stores.service';

@Roles(Role.USER)
@Controller('stores')
export class StoresController {
  constructor(private readonly stores: StoresService) {}

  @Get()
  list(@Query() query: ListStoresQuery, @CurrentUser() user: AuthUser) {
    return this.stores.listForUser(query, user.id);
  }

  @Put(':id/rating')
  rate(@Param('id', ParseIntPipe) id: number, @Body() dto: RateStoreDto, @CurrentUser() user: AuthUser) {
    return this.stores.rate(id, user.id, dto.value);
  }
}
