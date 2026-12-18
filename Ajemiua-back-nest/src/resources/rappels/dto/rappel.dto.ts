import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Partiel, Texte } from 'src/shared/validation/regles';

export class CreerRappelDto {
  @ApiProperty({ description: 'Texte arabe (peut être null)' })
  @Texte({ requis: true, nullable: true })
  contenu_arabe: string | null;

  @ApiPropertyOptional()
  @Texte({ nullable: true, vide: true })
  traduction?: string | null;

  @ApiProperty({ example: 'hadith' })
  @Texte({ requis: true, max: 30 })
  type: string;

  @ApiPropertyOptional()
  @Texte({ max: 50, nullable: true })
  rapporter_par?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 100, nullable: true })
  source?: string | null;
}

export class ModifierRappelDto extends Partiel(CreerRappelDto) {}
