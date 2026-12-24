import type { Role, Utilisateur } from 'src/generated/prisma/client';
import type { StockageService } from 'src/infrastructure/storage/stockage.service';
import { versRoleApi } from 'src/resources/roles/rbac.service';
import { num } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';

/** Utilisateur au format de l'API (mêmes champs que l'ancien CustomUserSerializer Django). */
export function versUtilisateurApi(
  u: Utilisateur,
  roles: Role[],
  stockage: StockageService,
) {
  return {
    id: num(u.id),
    matricule: u.matricule,
    nom: u.nom,
    prenom: u.prenom,
    filiere: u.filiere,
    niveau: u.niveau,
    genre: u.genre,
    telephone: u.telephone,
    email: u.email,
    photo: stockage.url(u.photo, 'image'),
    date_joined: iso(u.createdAt),
    is_member: u.isMember,
    is_admin: roles.some((r) => r.type.toLowerCase() === 'admin'),
    password_changed: u.passwordChanged,
    roles: roles.map(versRoleApi),
  };
}

export type UtilisateurApi = ReturnType<typeof versUtilisateurApi>;
