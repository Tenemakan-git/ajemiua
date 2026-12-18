import { Injectable } from '@nestjs/common';
import { hacherMotDePasse } from 'src/auth/mot-de-passe';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { peut } from 'src/auth/types/authenticated-user';
import {
  UtilisateurApi,
  versUtilisateurApi,
} from 'src/auth/utilisateur.mapper';
import {
  ErreursFormulaire,
  FichierEnvoye,
  verifierImage,
} from 'src/infrastructure/storage/fichiers';
import { StockageService } from 'src/infrastructure/storage/stockage.service';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Utilisateur } from 'src/generated/prisma/client';
import { ParametresService } from 'src/resources/parametres/parametres.service';
import { RbacService } from 'src/resources/roles/rbac.service';
import {
  MATRICULE_SYSTEME,
  PermissionCodes,
  ROLES,
} from 'src/shared/constants/permission-codes';
import {
  ErreurApi,
  ErreurChamps,
  introuvable,
  requeteInvalide,
} from 'src/shared/errors';
import { validerDto } from 'src/shared/validation/validation.pipe';
import { CreerMembreDto, ModifierMembreDto } from './dto/membre.dto';
import {
  COLONNES_REQUISES,
  FichierRecu,
  lignesVersMembres,
  lireTableau,
  messageDe,
} from './import-membres';

export interface MembreCree {
  user: UtilisateurApi;
  credentials: { matricule: string; password: string };
}

@Injectable()
export class MembresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rbac: RbacService,
    private readonly parametres: ParametresService,
    private readonly stockage: StockageService,
  ) {}

  private async versApi(utilisateurs: Utilisateur[]) {
    const roles = await this.rbac.rolesDe(utilisateurs.map((u) => u.id));
    return utilisateurs.map((u) =>
      versUtilisateurApi(u, roles.get(u.id) ?? [], this.stockage),
    );
  }

  async lister() {
    return this.versApi(
      await this.prisma.utilisateur.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    );
  }

  async trouver(id: number): Promise<Utilisateur> {
    const u = await this.prisma.utilisateur.findUnique({ where: { id } });
    if (!u) throw introuvable();
    return u;
  }

  async detail(id: number) {
    return (await this.versApi([await this.trouver(id)]))[0];
  }

  // ------------------------------------------------------------ matricules

  private initialesFiliere(filiere: string): string {
    const propre = (filiere || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '');
    return propre ? propre.slice(0, 3).padEnd(3, 'X') : 'ETU';
  }

  private async matriculePris(matricule: string): Promise<boolean> {
    const [u, utilise] = await Promise.all([
      this.prisma.utilisateur.findUnique({
        where: { matricule },
        select: { id: true },
      }),
      this.prisma.matriculeUtilise.findUnique({
        where: { matricule },
        select: { id: true },
      }),
    ]);
    return !!u || !!utilise;
  }

  /**
   * Matricule = 3 lettres de la filière (ou « AJE », selon les paramètres) + rang sur 3 chiffres + année sur 2 chiffres (ex. INF00126).
   * Le rang suivant part du plus grand rang déjà attribué (comptes actuels et historique des matricules).
   */
  async genererMatricule(filiere: string): Promise<string> {
    const { prefixeMatricule } = await this.parametres.lire();
    const prefixe =
      prefixeMatricule === 'aje' ? 'AJE' : this.initialesFiliere(filiere);
    const annee = String(new Date().getFullYear()).slice(-2);
    const motif = new RegExp(`^${prefixe}(\\d{3})${annee}$`);
    const filtre = { startsWith: prefixe, endsWith: annee };
    const [comptes, historique] = await Promise.all([
      this.prisma.utilisateur.findMany({
        where: { matricule: filtre },
        select: { matricule: true },
      }),
      this.prisma.matriculeUtilise.findMany({
        where: { matricule: filtre },
        select: { matricule: true },
      }),
    ]);
    let max = -1;
    for (const { matricule } of [...comptes, ...historique]) {
      const m = matricule ? motif.exec(matricule) : null;
      if (m) max = Math.max(max, Number(m[1]));
    }
    for (let rang = max + 1; rang <= 999; rang++) {
      const candidat = `${prefixe}${String(rang).padStart(3, '0')}${annee}`;
      if (!(await this.matriculePris(candidat))) return candidat;
    }
    throw requeteInvalide(
      "Le rang d'inscription a atteint la limite (999) pour cette filière et cette année.",
    );
  }

  // -------------------------------------------------------------- création

  /** E-mail en minuscules, refusé s'il appartient déjà à un autre compte. */
  private async emailLibre(
    email: string | null | undefined,
    sauf?: number,
  ): Promise<string | null | undefined> {
    if (!email) return email;
    const propre = email.toLowerCase();
    const pris = await this.prisma.utilisateur.findUnique({
      where: { email: propre },
      select: { id: true },
    });
    if (pris && pris.id !== sauf)
      throw new ErreurChamps({
        email: 'Cette adresse e-mail est déjà utilisée par un autre compte.',
      });
    return propre;
  }

  async creer(dto: CreerMembreDto): Promise<MembreCree> {
    const email = await this.emailLibre(dto.email);
    if (
      await this.prisma.utilisateur.findUnique({
        where: { telephone: dto.telephone },
      })
    ) {
      throw requeteInvalide(
        'Ce numéro de téléphone est déjà utilisé par un autre utilisateur.',
      );
    }
    let matricule = (dto.matricule ?? '').trim();
    if (matricule) {
      if (await this.matriculePris(matricule))
        throw requeteInvalide('Ce matricule existe déjà.');
    } else {
      matricule = await this.genererMatricule(dto.filiere);
    }
    const motDePasse =
      dto.default_password || (await this.parametres.motDePasseInitial());
    const changementObligatoire = await this.parametres.changementObligatoire();
    const utilisateur = await this.prisma.$transaction(async (tx) => {
      const u = await tx.utilisateur.create({
        data: {
          matricule,
          nom: dto.nom,
          prenom: dto.prenom,
          telephone: dto.telephone,
          filiere: dto.filiere,
          genre: dto.genre,
          email: email ?? null,
          password: await hacherMotDePasse(motDePasse),
          passwordChanged: !changementObligatoire,
          isMember: true,
        },
      });
      await tx.matriculeUtilise.createMany({
        data: [{ matricule }],
        skipDuplicates: true,
      });
      return u;
    });
    await this.rbac.ajouterRoleParType(utilisateur.id, ROLES.ETUDIANT);
    const [user] = await this.versApi([utilisateur]);
    return { user, credentials: { matricule, password: motDePasse } };
  }

  // ---------------------------------------------------------- modification

  async modifier(
    id: number,
    dto: ModifierMembreDto,
    acteur: AuthenticatedUser,
  ) {
    const utilisateur = await this.trouver(id);
    if (
      dto.matricule &&
      dto.matricule !== utilisateur.matricule &&
      (await this.matriculePris(dto.matricule))
    ) {
      throw new ErreurChamps({
        matricule: 'Un utilisateur avec ce matricule existe déjà.',
      });
    }
    if (dto.telephone && dto.telephone !== utilisateur.telephone) {
      if (
        await this.prisma.utilisateur.findUnique({
          where: { telephone: dto.telephone },
        })
      ) {
        throw new ErreurChamps({
          telephone: 'Un utilisateur avec ce téléphone existe déjà.',
        });
      }
    }

    const email = await this.emailLibre(dto.email, id);
    let roleIds: number[] | undefined;
    if (dto.roles_ids !== undefined) {
      roleIds = dto.roles_ids.map((x) => Number(x));
      if (utilisateur.matricule === MATRICULE_SYSTEME) {
        throw new ErreurChamps({
          roles_ids: "Le rôle du System Admin n'est pas modifiable.",
        });
      }
      // Pas d'escalade de privilèges : attribuer des rôles demande aussi roles:update.
      if (!peut(acteur, PermissionCodes.roles.update)) {
        throw new ErreurApi(
          403,
          'La permission "roles:update" est nécessaire pour modifier les rôles.',
        );
      }
      if (utilisateur.id === acteur.utilisateur.id) {
        throw new ErreurChamps({
          roles_ids: 'Vous ne pouvez pas modifier vos propres rôles.',
        });
      }
      const trouves = await this.prisma.role.findMany({
        where: { id: { in: roleIds } },
        select: { id: true },
      });
      const manquant = roleIds.find(
        (rid) => !trouves.some((r) => r.id === rid),
      );
      if (manquant !== undefined) {
        throw new ErreurChamps({
          roles_ids: `Clé primaire "${manquant}" non valide - l'objet n'existe pas.`,
        });
      }
    }
    if (dto.is_member === false && utilisateur.id === acteur.utilisateur.id) {
      throw requeteInvalide(
        'Vous ne pouvez pas désactiver votre propre compte.',
      );
    }

    const modifie = await this.prisma.utilisateur.update({
      where: { id },
      data: {
        matricule: dto.matricule,
        nom: dto.nom,
        prenom: dto.prenom,
        filiere: dto.filiere,
        genre: dto.genre,
        telephone: dto.telephone,
        email,
        isMember: dto.is_member,
        passwordChanged: dto.password_changed,
      },
    });
    if (modifie.matricule && modifie.matricule !== utilisateur.matricule) {
      await this.prisma.matriculeUtilise.createMany({
        data: [{ matricule: modifie.matricule }],
        skipDuplicates: true,
      });
    }
    if (roleIds !== undefined) await this.rbac.definirRoles(id, roleIds);
    return (await this.versApi([modifie]))[0];
  }

  // ------------------------------------------------- mot de passe et photo

  /**
   * Remet le mot de passe provisoire (changement obligatoire à la prochaine connexion)
   * et ferme les sessions ouvertes du membre.
   */
  async reinitialiserMotDePasse(
    id: number,
    motDePasseChoisi: string | undefined,
    acteur: AuthenticatedUser,
  ) {
    const utilisateur = await this.trouver(id);
    if (utilisateur.id === acteur.utilisateur.id)
      throw requeteInvalide(
        'Pour ton propre compte, utilise « Changer mon mot de passe ».',
      );
    const motDePasse =
      motDePasseChoisi || (await this.parametres.motDePasseInitial());
    await this.prisma.$transaction([
      this.prisma.utilisateur.update({
        where: { id },
        data: {
          password: await hacherMotDePasse(motDePasse),
          passwordChanged: false,
          echecsConnexion: 0,
          bloqueJusqua: null,
        },
      }),
      this.prisma.jetonRafraichissement.updateMany({
        where: { utilisateurId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return {
      message:
        'Mot de passe réinitialisé : le membre devra le changer à sa prochaine connexion.',
      credentials: { matricule: utilisateur.matricule, password: motDePasse },
    };
  }

  async changerPhoto(id: number, fichier: FichierEnvoye | undefined) {
    const utilisateur = await this.trouver(id);
    const erreurs = new ErreursFormulaire();
    verifierImage(erreurs, 'photo', fichier, { obligatoire: true });
    erreurs.leverSiErreurs();
    const photo = await this.stockage.enregistrer(
      fichier!,
      'photos_membres',
      'image',
    );
    const modifie = await this.prisma.utilisateur.update({
      where: { id },
      data: { photo },
    });
    await this.stockage.supprimer(utilisateur.photo, 'image');
    return (await this.versApi([modifie]))[0];
  }

  async retirerPhoto(id: number) {
    const utilisateur = await this.trouver(id);
    const modifie = await this.prisma.utilisateur.update({
      where: { id },
      data: { photo: null },
    });
    await this.stockage.supprimer(utilisateur.photo, 'image');
    return (await this.versApi([modifie]))[0];
  }

  // ------------------------------------------------------------ suppression

  /**
   * Le contenu créé par le membre est gardé : ses actualités (auteur obligatoire) passent à celui qui supprime,
   * le reste perd simplement son auteur. Django, lui, supprimait tout en cascade.
   */
  async supprimer(id: number, acteur: AuthenticatedUser) {
    const utilisateur = await this.trouver(id);
    const acteurId = acteur.utilisateur.id;
    if (utilisateur.id === acteurId)
      throw requeteInvalide(
        'Vous ne pouvez pas supprimer votre propre compte.',
      );
    if (utilisateur.matricule === MATRICULE_SYSTEME)
      throw requeteInvalide(
        'Le compte System Admin ne peut pas être supprimé.',
      );
    await this.prisma.$transaction(async (tx) => {
      await tx.actualite.updateMany({
        where: { utilisateurId: id },
        data: { utilisateurId: acteurId },
      });
      await tx.utilisateur.delete({ where: { id } });
    });
    await this.stockage.supprimer(utilisateur.photo, 'image');
  }

  // ----------------------------------------------------------------- import

  async importer(
    fichier: FichierRecu | undefined,
    motDePasseParDefaut: string | undefined,
  ) {
    if (!fichier) {
      throw requeteInvalide('Aucun fichier fourni.', {
        instructions:
          "Envoyez le fichier en multipart/form-data avec la clé 'file'.",
      });
    }
    const motDePasse =
      motDePasseParDefaut || (await this.parametres.motDePasseInitial());
    const { entetes, lignes } = await lireTableau(fichier);
    if (!lignes.length) throw requeteInvalide('Le fichier Excel est vide.');
    const manquantes = COLONNES_REQUISES.filter((c) => !entetes.includes(c));
    if (manquantes.length) {
      throw requeteInvalide(
        `Colonnes manquantes dans le fichier Excel: ${manquantes.join(', ')}`,
        {
          colonnes_requises: COLONNES_REQUISES,
          colonnes_trouvees: entetes,
        },
      );
    }

    const created: MembreCree[] = [];
    const errors: { row: number; detail: string }[] = [];
    for (const { numero, donnees } of lignesVersMembres(
      entetes,
      lignes,
      motDePasse,
    )) {
      if (!donnees.nom || !donnees.prenom || !donnees.telephone) {
        errors.push({
          row: numero,
          detail: 'Champs requis manquants (nom, prenom, telephone).',
        });
        continue;
      }
      try {
        created.push(
          await this.creer(await validerDto(CreerMembreDto, donnees)),
        );
      } catch (e) {
        errors.push({ row: numero, detail: messageDe(e) });
      }
    }
    if (!created.length) {
      throw requeteInvalide("Aucun utilisateur n'a été créé.", {
        created_count: 0,
        error_count: errors.length,
        errors,
      });
    }
    return {
      message: 'Import terminé.',
      created_count: created.length,
      error_count: errors.length,
      created,
      errors,
    };
  }
}
