import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '@app/auth/decorators/roles.decorator';
import { Permissions } from '@app/auth/decorators/permissions.decorator';
import { RoleName, PermissionName } from '@app/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Only admins/super admins can list all users.
  @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // Permission-based check instead of role check — anyone holding this
  // permission can create users, regardless of their specific role.
  @Permissions(PermissionName.USERS_CREATE)
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Permissions(PermissionName.USERS_READ)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }
}
