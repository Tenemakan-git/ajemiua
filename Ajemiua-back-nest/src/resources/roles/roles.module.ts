import { Module } from '@nestjs/common';
import {
  AttributionsController,
  PermissionsController,
  RolePermissionsController,
  RolesController,
} from './roles.controller';
import { RbacService } from './rbac.service';
import { RolesService } from './roles.service';

@Module({
  controllers: [
    RolesController,
    PermissionsController,
    RolePermissionsController,
    AttributionsController,
  ],
  providers: [RbacService, RolesService],
  exports: [RbacService],
})
export class RolesModule {}
