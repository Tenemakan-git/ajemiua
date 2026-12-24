import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import type {
  AuthenticatedUser,
  RoleResume,
} from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Role, Utilisateur } from 'src/generated/prisma/client';
import {
  PERMISSION_LABELS,
  ROLES,
} from 'src/shared/constants/permission-codes';
import { num, numOuNull } from 'src/shared/utils/id';

export const roleResume = (
  r: Pick<Role, 'id' | 'type' | 'auteurId'>,
): RoleResume => ({
  id: num(r.id),
  type: r.type,
  auteurId: numOuNull(r.auteurId),
});

/** Rôle au format de l'API : `{id, type, description, auteur_role}`. */
export const versRoleApi = (
  r: Pick<Role, 'id' | 'type' | 'auteurId'> & { description?: string | null },
) => ({
  id: num(r.id),
  type: r.type,
  description: r.description ?? null,
  auteur_role: numOuNull(r.auteurId),
});

const estAdmin = (type: string) => type.toLowerCase() === ROLES.ADMIN;

/**
 * Rôles et permissions. Les rôles d'un utilisateur sont dans `utilisateur_roles` (UtilisateurRole) ;
 * ses droits sont l'union des permissions de ses rôles.
 */
@Injectable()
export class RbacService implements OnApplicationBootstrap {
  private readonly logger = new Logger('RBAC');

  constructor(private readonly prisma: PrismaService) {}

  /** Au démarrage : rôles et permissions par défaut. */
  async onApplicationBootstrap() {
    await this.seed();
  }

  /** Crée les rôles et codes manquants, met à jour les libellés, donne tout au rôle admin. Idempotent. */
  async seed() {
    for (const type of Object.values(ROLES)) {
      await this.prisma.role.upsert({
        where: { type },
        update: {},
        create: { type },
      });
    }
    let crees = 0;
    for (const [code, label] of Object.entries(PERMISSION_LABELS)) {
      const existante = await this.prisma.permission.findUnique({
        where: { code },
      });
      if (!existante) {
        await this.prisma.permission.create({ data: { code, label } });
        crees++;
      } else if (existante.label !== label) {
        await this.prisma.permission.update({
          where: { id: existante.id },
          data: { label },
        });
      }
    }
    const admin = await this.prisma.role.findUniqueOrThrow({
      where: { type: ROLES.ADMIN },
    });
    const manquantes = await this.prisma.permission.findMany({
      where: { roles: { none: { roleId: admin.id } } },
      select: { id: true },
    });
    if (manquantes.length) {
      await this.prisma.rolePermission.createMany({
        data: manquantes.map((p) => ({ roleId: admin.id, permissionId: p.id })),
        skipDuplicates: true,
      });
    }
    if (crees || manquantes.length) {
      this.logger.log(
        `Permissions créées : ${crees}, ajoutées au rôle admin : ${manquantes.length}`,
      );
    }
  }

  /** Rôles de plusieurs utilisateurs (triés par id), en une requête. */
  async rolesDe(ids: number[]): Promise<Map<number, Role[]>> {
    const resultat = new Map<number, Role[]>(ids.map((id) => [id, []]));
    if (!ids.length) return resultat;
    const liens = await this.prisma.utilisateurRole.findMany({
      where: { utilisateurId: { in: ids } },
      include: { role: true },
      orderBy: { roleId: 'asc' },
    });
    for (const l of liens) resultat.get(l.utilisateurId)?.push(l.role);
    return resultat;
  }

  async rolesDeUn(id: number): Promise<Role[]> {
    return (await this.rolesDe([id])).get(id) ?? [];
  }

  /** Utilisateur de la requête : rôles + codes de permission. */
  async utilisateurAuthentifie(
    utilisateur: Utilisateur,
  ): Promise<AuthenticatedUser> {
    const roles = await this.rolesDeUn(utilisateur.id);
    const permissions = await this.prisma.permission.findMany({
      where: { roles: { some: { roleId: { in: roles.map((r) => r.id) } } } },
      select: { code: true },
      orderBy: { code: 'asc' },
    });
    return {
      id: num(utilisateur.id),
      utilisateur,
      roles: roles.map(roleResume),
      permissions: permissions.map((p) => p.code),
      isAdmin: roles.some((r) => estAdmin(r.type)),
    };
  }

  /** Remplace les rôles d'un utilisateur. */
  async definirRoles(utilisateurId: number, roleIds: number[]) {
    const voulus = [...new Set(roleIds.map(String))].map((x) => Number(x));
    await this.prisma.$transaction([
      this.prisma.utilisateurRole.deleteMany({
        where: { utilisateurId, roleId: { notIn: voulus } },
      }),
      this.prisma.utilisateurRole.createMany({
        data: voulus.map((roleId) => ({ utilisateurId, roleId })),
        skipDuplicates: true,
      }),
    ]);
  }

  /** Ajoute un rôle par son nom (créé s'il n'existe pas). */
  async ajouterRoleParType(utilisateurId: number, type: string) {
    const role = await this.prisma.role.upsert({
      where: { type },
      update: {},
      create: { type },
    });
    await this.prisma.utilisateurRole.createMany({
      data: [{ utilisateurId, roleId: role.id }],
      skipDuplicates: true,
    });
  }

  estRoleAdmin(type: string) {
    return estAdmin(type);
  }
}
