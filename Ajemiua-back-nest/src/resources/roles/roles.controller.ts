import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { Permissions } from 'src/shared/decorators/route-access.decorator';
import { toId } from 'src/shared/utils/id';
import {
  CreerAttributionDto,
  CreerPermissionDto,
  CreerRoleDto,
  CreerRolePermissionDto,
  ModifierAttributionDto,
  ModifierPermissionDto,
  ModifierRoleDto,
  ModifierRolePermissionDto,
} from './dto/roles.dto';
import { RolesService } from './roles.service';

const { roles, permissions } = PermissionCodes;

@ApiTags('Rôles et permissions')
@ApiBearerAuth()
@Controller('api/roles')
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Permissions(roles.read)
  @Get()
  lister() {
    return this.service.listerRoles();
  }

  @Permissions(roles.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detailRole(toId(id));
  }

  @Permissions(roles.create)
  @Post()
  creer(@Body() dto: CreerRoleDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.enregistrerRole(null, dto, user);
  }

  @Permissions(roles.update)
  @Put(':id')
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.enregistrerRole(toId(id), dto, user);
  }

  @Permissions(roles.update)
  @Patch(':id')
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.enregistrerRole(toId(id), dto, user);
  }

  @Permissions(roles.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimerRole(toId(id));
  }
}

@ApiTags('Rôles et permissions')
@ApiBearerAuth()
@Controller('api/permissions')
export class PermissionsController {
  constructor(private readonly service: RolesService) {}

  @Permissions(permissions.read)
  @Get()
  lister() {
    return this.service.listerPermissions();
  }

  @Permissions(permissions.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detailPermission(toId(id));
  }

  @Permissions(permissions.create)
  @Post()
  creer(@Body() dto: CreerPermissionDto) {
    return this.service.enregistrerPermission(null, dto);
  }

  @Permissions(permissions.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerPermissionDto) {
    return this.service.enregistrerPermission(toId(id), dto);
  }

  @Permissions(permissions.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierPermissionDto) {
    return this.service.enregistrerPermission(toId(id), dto);
  }

  @Permissions(permissions.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimerPermission(toId(id));
  }
}

/** Droits de chaque rôle (cases à cocher de l'écran des rôles). */
@ApiTags('Rôles et permissions')
@ApiBearerAuth()
@Controller('api/role-permissions')
export class RolePermissionsController {
  constructor(private readonly service: RolesService) {}

  @Permissions(roles.read)
  @Get()
  lister() {
    return this.service.listerRolePermissions();
  }

  @Permissions(roles.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detailRolePermission(toId(id));
  }

  @Permissions(roles.update)
  @Post()
  creer(@Body() dto: CreerRolePermissionDto) {
    return this.service.enregistrerRolePermission(null, dto);
  }

  @Permissions(roles.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerRolePermissionDto) {
    return this.service.enregistrerRolePermission(toId(id), dto);
  }

  @Permissions(roles.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierRolePermissionDto) {
    return this.service.enregistrerRolePermission(toId(id), dto);
  }

  @Permissions(roles.update)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimerRolePermission(toId(id));
  }
}

/** Rôles de chaque membre. */
@ApiTags('Rôles et permissions')
@ApiBearerAuth()
@Controller('api/userroles')
export class AttributionsController {
  constructor(private readonly service: RolesService) {}

  @Permissions(roles.read)
  @Get()
  lister() {
    return this.service.listerAttributions();
  }

  @Permissions(roles.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detailAttribution(toId(id));
  }

  @Permissions(roles.update)
  @Post()
  creer(
    @Body() dto: CreerAttributionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.creerAttribution(dto, user);
  }

  @Permissions(roles.update)
  @Put(':id')
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerAttributionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.modifierAttribution(toId(id), dto, user);
  }

  @Permissions(roles.update)
  @Patch(':id')
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierAttributionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.modifierAttribution(toId(id), dto, user);
  }

  @Permissions(roles.update)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.service.supprimerAttribution(toId(id), user);
  }
}
