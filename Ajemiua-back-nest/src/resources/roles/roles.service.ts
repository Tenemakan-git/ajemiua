import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type {
  Permission,
  RolePermission,
  UtilisateurRole,
} from 'src/generated/prisma/client';
import {
  MATRICULE_SYSTEME,
  ROLES,
} from 'src/shared/constants/permission-codes';
import { ErreurChamps, introuvable, requeteInvalide } from 'src/shared/errors';
import { num } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import {
  CreerAttributionDto,
  CreerPermissionDto,
  CreerRolePermissionDto,
  ModifierAttributionDto,
  ModifierPermissionDto,
  ModifierRoleDto,
  ModifierRolePermissionDto,
} from './dto/roles.dto';
import { versRoleApi } from './rbac.service';

const versPermissionApi = (p: Permission) => ({
  id: num(p.id),
  code: p.code,
  label: p.label,
  description: p.description,
  created_at: iso(p.createdAt),
  updated_at: iso(p.updatedAt),
});
const versRolePermissionApi = (rp: RolePermission) => ({
  id: num(rp.id),
  role: num(rp.roleId),
  permission: num(rp.permissionId),
  created_at: iso(rp.createdAt),
});
const versAttributionApi = (l: UtilisateurRole, date: Date | null = null) => ({
  id: num(l.id),
  user: num(l.utilisateurId),
  role: num(l.roleId),
  date_attribution: iso(date),
});

const inexistant = (id: number) =>
  `Clé primaire "${id}" non valide - l'objet n'existe pas.`;
const ROLES_PERSO = 'Vous ne pouvez pas modifier vos propres rôles.';
const ROLE_SYSTEME = "Le rôle du System Admin n'est pas modifiable.";

/** Écrans « Rôles et permissions » : rôles, codes, droits de chaque rôle, rôles de chaque membre. */
@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Vérifie que les références existent (erreur DRF par champ sinon). */
  private async verifierReferences(
    refs: {
      champ: string;
      id?: number | null;
      table: 'role' | 'permission' | 'utilisateur';
    }[],
  ) {
    const erreurs: Record<string, string> = {};
    for (const { champ, id, table } of refs) {
      if (id === undefined || id === null) continue;
      const where = { where: { id: Number(id) }, select: { id: true } };
      const existe =
        table === 'role'
          ? await this.prisma.role.findUnique(where)
          : table === 'permission'
            ? await this.prisma.permission.findUnique(where)
            : await this.prisma.utilisateur.findUnique(where);
      if (!existe) erreurs[champ] = inexistant(id);
    }
    if (Object.keys(erreurs).length) throw new ErreurChamps(erreurs);
  }

  // ------------------------------------------------------------------ rôles

  async listerRoles() {
    return (await this.prisma.role.findMany({ orderBy: { id: 'asc' } })).map(
      versRoleApi,
    );
  }

  private async role(id: number) {
    const r = await this.prisma.role.findUnique({ where: { id } });
    if (!r) throw introuvable();
    return r;
  }

  async detailRole(id: number) {
    return versRoleApi(await this.role(id));
  }

  async enregistrerRole(
    id: number | null,
    dto: ModifierRoleDto,
    acteur: AuthenticatedUser,
  ) {
    await this.verifierReferences([
      { champ: 'auteur_role', id: dto.auteur_role, table: 'utilisateur' },
    ]);
    const actuel = id === null ? null : await this.role(id);
    if (dto.type !== undefined) {
      const autre = await this.prisma.role.findUnique({
        where: { type: dto.type },
      });
      if (autre && autre.id !== actuel?.id)
        throw new ErreurChamps({
          type: 'Un objet role avec ce champ type existe déjà.',
        });
      if (actuel?.type === ROLES.ADMIN && dto.type !== ROLES.ADMIN)
        throw requeteInvalide('Le rôle "admin" ne peut pas être renommé.');
    }
    const auteurId =
      dto.auteur_role === undefined
        ? undefined
        : dto.auteur_role === null
          ? null
          : Number(dto.auteur_role);
    const role = actuel
      ? await this.prisma.role.update({
          where: { id: actuel.id },
          data: {
            type: dto.type,
            description: dto.description === '' ? null : dto.description,
            auteurId,
          },
        })
      : await this.prisma.role.create({
          data: {
            type: dto.type!,
            description: dto.description || null,
            auteurId: auteurId ?? acteur.utilisateur.id,
          },
        });
    return versRoleApi(role);
  }

  async supprimerRole(id: number) {
    const role = await this.role(id);
    if (role.type === ROLES.ADMIN)
      throw requeteInvalide('Le rôle "admin" ne peut pas être supprimé.');
    await this.prisma.$transaction([
      this.prisma.utilisateurRole.deleteMany({ where: { roleId: id } }),
      this.prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      this.prisma.role.delete({ where: { id } }),
    ]);
  }

  // ------------------------------------------------------------ permissions

  async listerPermissions() {
    return (
      await this.prisma.permission.findMany({ orderBy: { code: 'asc' } })
    ).map(versPermissionApi);
  }

  private async permission(id: number) {
    const p = await this.prisma.permission.findUnique({ where: { id } });
    if (!p) throw introuvable();
    return p;
  }

  async detailPermission(id: number) {
    return versPermissionApi(await this.permission(id));
  }

  async enregistrerPermission(
    id: number | null,
    dto: ModifierPermissionDto | CreerPermissionDto,
  ) {
    const actuelle = id === null ? null : await this.permission(id);
    if (dto.code !== undefined) {
      const autre = await this.prisma.permission.findUnique({
        where: { code: dto.code },
      });
      if (autre && autre.id !== actuelle?.id)
        throw new ErreurChamps({
          code: 'Un objet permission avec ce champ code existe déjà.',
        });
    }
    const data = {
      code: dto.code,
      label: dto.label,
      description: dto.description,
    };
    const p = actuelle
      ? await this.prisma.permission.update({
          where: { id: actuelle.id },
          data,
        })
      : await this.prisma.permission.create({
          data: { ...data, code: dto.code!, label: dto.label! },
        });
    return versPermissionApi(p);
  }

  async supprimerPermission(id: number) {
    await this.permission(id);
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { permissionId: id } }),
      this.prisma.permission.delete({ where: { id } }),
    ]);
  }

  // ---------------------------------------------------- droits de chaque rôle

  async listerRolePermissions() {
    const liens = await this.prisma.rolePermission.findMany({
      orderBy: [{ roleId: 'asc' }, { permissionId: 'asc' }],
    });
    return liens.map(versRolePermissionApi);
  }

  private async rolePermission(id: number) {
    const rp = await this.prisma.rolePermission.findUnique({ where: { id } });
    if (!rp) throw introuvable();
    return rp;
  }

  async detailRolePermission(id: number) {
    return versRolePermissionApi(await this.rolePermission(id));
  }

  async enregistrerRolePermission(
    id: number | null,
    dto: ModifierRolePermissionDto | CreerRolePermissionDto,
  ) {
    await this.verifierReferences([
      { champ: 'role', id: dto.role, table: 'role' },
      { champ: 'permission', id: dto.permission, table: 'permission' },
    ]);
    const actuel = id === null ? null : await this.rolePermission(id);
    const roleId = dto.role !== undefined ? Number(dto.role) : actuel!.roleId;
    const permissionId =
      dto.permission !== undefined
        ? Number(dto.permission)
        : actuel!.permissionId;
    const doublon = await this.prisma.rolePermission.findUnique({
      where: { roleId_permissionId: { roleId, permissionId } },
    });
    if (doublon && doublon.id !== actuel?.id) {
      throw new ErreurChamps({
        non_field_errors:
          'Les champs role, permission doivent former un ensemble unique.',
      });
    }
    const rp = actuel
      ? await this.prisma.rolePermission.update({
          where: { id: actuel.id },
          data: { roleId, permissionId },
        })
      : await this.prisma.rolePermission.create({
          data: { roleId, permissionId },
        });
    return versRolePermissionApi(rp);
  }

  async supprimerRolePermission(id: number) {
    const rp = await this.prisma.rolePermission.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!rp) throw introuvable();
    if (rp.role.type === ROLES.ADMIN)
      throw requeteInvalide(
        'Les permissions du rôle "admin" ne peuvent pas être retirées.',
      );
    await this.prisma.rolePermission.delete({ where: { id } });
  }

  // ------------------------------------- rôles de chaque membre (/api/userroles/)

  /**
   * Les attributions sont dans `utilisateur_roles` (l'ancienne table Django `api_userrole`
   * n'était pas tenue à jour par Django). Le format de réponse reste celui de l'ancienne API.
   */
  async listerAttributions() {
    return (
      await this.prisma.utilisateurRole.findMany({ orderBy: { id: 'asc' } })
    ).map((l) => versAttributionApi(l));
  }

  private async attribution(id: number) {
    const l = await this.prisma.utilisateurRole.findUnique({
      where: { id },
      include: { utilisateur: { select: { matricule: true } } },
    });
    if (!l) throw introuvable();
    return l;
  }

  async detailAttribution(id: number) {
    return versAttributionApi(await this.attribution(id));
  }

  async creerAttribution(dto: CreerAttributionDto, acteur: AuthenticatedUser) {
    await this.verifierReferences([
      { champ: 'user', id: dto.user, table: 'utilisateur' },
      { champ: 'role', id: dto.role, table: 'role' },
    ]);
    const utilisateurId = Number(dto.user);
    const roleId = Number(dto.role);
    if (utilisateurId === acteur.utilisateur.id)
      throw requeteInvalide(ROLES_PERSO);
    if (
      await this.prisma.utilisateurRole.findUnique({
        where: { utilisateurId_roleId: { utilisateurId, roleId } },
      })
    ) {
      throw new ErreurChamps({
        non_field_errors:
          'Les champs user, role doivent former un ensemble unique.',
      });
    }
    const lien = await this.prisma.utilisateurRole.create({
      data: { utilisateurId, roleId },
    });
    return versAttributionApi(lien, new Date());
  }

  async modifierAttribution(
    id: number,
    dto: ModifierAttributionDto,
    acteur: AuthenticatedUser,
  ) {
    const lien = await this.attribution(id);
    await this.verifierReferences([
      { champ: 'user', id: dto.user, table: 'utilisateur' },
      { champ: 'role', id: dto.role, table: 'role' },
    ]);
    const utilisateurId =
      dto.user !== undefined ? Number(dto.user) : lien.utilisateurId;
    const roleId = dto.role !== undefined ? Number(dto.role) : lien.roleId;
    if (
      utilisateurId === acteur.utilisateur.id ||
      lien.utilisateurId === acteur.utilisateur.id
    )
      throw requeteInvalide(ROLES_PERSO);
    if (lien.utilisateur.matricule === MATRICULE_SYSTEME)
      throw requeteInvalide(ROLE_SYSTEME);
    const doublon = await this.prisma.utilisateurRole.findUnique({
      where: { utilisateurId_roleId: { utilisateurId, roleId } },
    });
    if (doublon && doublon.id !== lien.id) {
      throw new ErreurChamps({
        non_field_errors:
          'Les champs user, role doivent former un ensemble unique.',
      });
    }
    return versAttributionApi(
      await this.prisma.utilisateurRole.update({
        where: { id },
        data: { utilisateurId, roleId },
      }),
    );
  }

  async supprimerAttribution(id: number, acteur: AuthenticatedUser) {
    const lien = await this.attribution(id);
    if (lien.utilisateurId === acteur.utilisateur.id)
      throw requeteInvalide(ROLES_PERSO);
    if (lien.utilisateur.matricule === MATRICULE_SYSTEME)
      throw requeteInvalide(ROLE_SYSTEME);
    await this.prisma.utilisateurRole.delete({ where: { id } });
  }
}
