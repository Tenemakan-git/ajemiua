import { SetMetadata } from '@nestjs/common';
import {
  IS_PUBLIC_KEY,
  MOT_DE_PASSE_PROVISOIRE_KEY,
  PERMISSION_KEY,
} from '../constants/auth.constants';

/** Exige tous les codes donnés (ex. `@Permissions(PermissionCodes.news.create)`). Un admin les a tous. */
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSION_KEY, permissions);

/** Route sans connexion. Un jeton fourni est quand même lu : le bureau voit alors aussi les brouillons. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Route utilisable avant d'avoir changé le mot de passe provisoire (1re connexion). */
export const AvantChangementMotDePasse = () =>
  SetMetadata(MOT_DE_PASSE_PROVISOIRE_KEY, true);
