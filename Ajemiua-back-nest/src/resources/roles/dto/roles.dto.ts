import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Reference, Texte, Partiel } from 'src/shared/validation/regles';

export class CreerRoleDto {
  @ApiProperty({ example: 'tresorier' })
  @Texte({ requis: true, max: 20 })
  type: string;

  @ApiPropertyOptional({
    maxLength: 255,
    example: 'Gère la trésorerie et les cotisations',
  })
  @Texte({ max: 255, nullable: true, vide: true })
  description?: string | null;

  @ApiPropertyOptional({
    description: 'Créateur (par défaut : utilisateur connecté)',
  })
  @Reference({ nullable: true })
  auteur_role?: number | null;
}
export class ModifierRoleDto extends Partiel(CreerRoleDto) {}

export class CreerPermissionDto {
  @ApiProperty({ example: 'news:read' })
  @Texte({ requis: true, max: 120 })
  code: string;

  @ApiProperty()
  @Texte({ requis: true, max: 255 })
  label: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  description?: string;
}
export class ModifierPermissionDto extends Partiel(CreerPermissionDto) {}

export class CreerRolePermissionDto {
  @ApiProperty()
  @Reference({ requis: true })
  role: number;

  @ApiProperty()
  @Reference({ requis: true })
  permission: number;
}
export class ModifierRolePermissionDto extends Partiel(
  CreerRolePermissionDto,
) {}

export class CreerAttributionDto {
  @ApiProperty()
  @Reference({ requis: true })
  user: number;

  @ApiProperty()
  @Reference({ requis: true })
  role: number;
}
export class ModifierAttributionDto extends Partiel(CreerAttributionDto) {}
