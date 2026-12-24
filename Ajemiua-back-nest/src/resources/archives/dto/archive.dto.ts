import { ApiProperty } from '@nestjs/swagger';
import { Partiel, Texte } from 'src/shared/validation/regles';

export class CreerArchiveDto {
  @ApiProperty({ maxLength: 30 })
  @Texte({ requis: true, max: 30 })
  titre: string;

  @ApiProperty()
  @Texte({ requis: true })
  contenu: string;

  @ApiProperty()
  @Texte({ requis: true, max: 20 })
  type: string;
}

export class ModifierArchiveDto extends Partiel(CreerArchiveDto) {}
