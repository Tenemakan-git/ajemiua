import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { StockageService } from 'src/infrastructure/storage/stockage.service';
import {
  ErreursFormulaire,
  FichierEnvoye,
  verifierImage,
} from 'src/infrastructure/storage/fichiers';
import type { Utilisateur } from 'src/generated/prisma/client';
import { ParametresService } from 'src/resources/parametres/parametres.service';
import { RbacService } from 'src/resources/roles/rbac.service';
import { ErreurApi, ErreurChamps, requeteInvalide } from 'src/shared/errors';
import { ChangerMotDePasseDto, ModifierProfilDto } from './dto/auth.dto';
import { JetonInvalide, JetonsService } from './jetons.service';
import {
  aRehacher,
  hacherMotDePasse,
  problemesMotDePasse,
  verifierMotDePasse,
} from './mot-de-passe';
import type {
  AuthenticatedUser,
  JetonPayload,
} from './types/authenticated-user';
import { versUtilisateurApi } from './utilisateur.mapper';

const COMPTE_DESACTIVE =
  "Votre compte a été désactivé. Veuillez contacter l'administrateur.";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jetons: JetonsService,
    private readonly rbac: RbacService,
    private readonly stockage: StockageService,
    private readonly parametres: ParametresService,
  ) {}

  private versApi(
    u: Utilisateur,
    roles: Parameters<typeof versUtilisateurApi>[1],
  ) {
    return versUtilisateurApi(u, roles, this.stockage);
  }

  /** Après trop d'échecs d'affilée, le compte est bloqué quelques minutes (réglages « Sécurité »). */
  private async compterEchec(id: number) {
    const { tentativesMax, dureeBlocageMinutes } = await this.parametres.lire();
    const { echecsConnexion } = await this.prisma.utilisateur.update({
      where: { id },
      data: { echecsConnexion: { increment: 1 } },
    });
    if (echecsConnexion >= tentativesMax)
      await this.prisma.utilisateur.update({
        where: { id },
        data: {
          echecsConnexion: 0,
          bloqueJusqua: new Date(Date.now() + dureeBlocageMinutes * 60_000),
        },
      });
  }

  /** Vérifie matricule + mot de passe ; recalcule le hash s'il est trop faible. */
  private async authentifier(
    matricule: string,
    motDePasse: string,
    messageInvalide: string,
  ): Promise<Utilisateur> {
    const utilisateur = await this.prisma.utilisateur.findUnique({
      where: { matricule },
    });
    if (utilisateur?.bloqueJusqua && utilisateur.bloqueJusqua > new Date()) {
      const minutes = Math.ceil(
        (utilisateur.bloqueJusqua.getTime() - Date.now()) / 60_000,
      );
      const message = `Trop de tentatives. Réessaie dans ${minutes} min, ou demande au bureau de réinitialiser ton mot de passe.`;
      throw new ErreurApi(429, message, { non_field_errors: [message] });
    }
    const motDePasseJuste =
      !!utilisateur &&
      (await verifierMotDePasse(motDePasse, utilisateur.password));
    if (utilisateur && !motDePasseJuste)
      await this.compterEchec(utilisateur.id);
    // is_active = false : compte bloqué
    if (!utilisateur || !utilisateur.isActive || !motDePasseJuste) {
      throw new ErreurApi(400, messageInvalide, {
        non_field_errors: [messageInvalide],
      });
    }
    return this.prisma.utilisateur.update({
      where: { id: utilisateur.id },
      data: {
        derniereConnexion: new Date(),
        echecsConnexion: 0,
        bloqueJusqua: null,
        ...(aRehacher(utilisateur.password)
          ? { password: await hacherMotDePasse(motDePasse) }
          : {}),
      },
    });
  }

  async connexion(matricule: string, motDePasse: string) {
    const utilisateur = await this.authentifier(
      matricule,
      motDePasse,
      'Matricule ou mot de passe incorrect.',
    );
    if (!utilisateur.isMember) throw new ErreurApi(403, COMPTE_DESACTIVE);
    const roles = await this.rbac.rolesDeUn(utilisateur.id);
    const reponse: Record<string, unknown> = {
      ...this.versApi(utilisateur, roles),
      tokens: await this.jetons.emettrePaire(utilisateur.id),
    };
    if (!utilisateur.passwordChanged) {
      reponse.password_change_required = true;
      reponse.message =
        'Vous devez changer votre mot de passe à la première connexion.';
    }
    return reponse;
  }

  async connexionAdmin(matricule: string, motDePasse: string) {
    const utilisateur = await this.authentifier(
      matricule,
      motDePasse,
      'Identifiants incorrects.',
    );
    const roles = await this.rbac.rolesDeUn(utilisateur.id);
    if (!roles.some((r) => this.rbac.estRoleAdmin(r.type))) {
      throw new ErreurApi(400, "Vous n'êtes pas autorisé.", {
        non_field_errors: ["Vous n'êtes pas autorisé."],
      });
    }
    if (!utilisateur.isMember) throw new ErreurApi(403, COMPTE_DESACTIVE);
    return {
      admin: this.versApi(utilisateur, roles),
      tokens: await this.jetons.emettrePaire(utilisateur.id),
    };
  }

  /** Rafraîchissement avec rotation : l'ancien jeton de rafraîchissement passe en liste noire. */
  async rafraichir(jeton: string) {
    try {
      const payload = this.jetons.verifier(jeton, 'refresh');
      if (await this.jetons.estRevoque(payload.jti)) throw new JetonInvalide();
      const utilisateur = await this.prisma.utilisateur.findUnique({
        where: { id: this.jetons.utilisateurDe(payload) },
      });
      if (!utilisateur || !utilisateur.isActive || !utilisateur.isMember)
        throw new JetonInvalide();
      await this.jetons.revoquer(payload);
      return await this.jetons.emettrePaire(utilisateur.id);
    } catch (e) {
      if (e instanceof JetonInvalide)
        throw new ErreurApi(401, 'Le jeton est invalide ou expiré.', {
          code: 'token_not_valid',
        });
      throw e;
    }
  }

  async deconnexion(jeton: string) {
    try {
      await this.jetons.revoquer(this.jetons.verifier(jeton, 'refresh'));
    } catch {
      throw requeteInvalide('Jeton de rafraîchissement invalide.');
    }
  }

  /** Appelé par la stratégie JWT : null si le jeton ne correspond plus à un membre actif. */
  async depuisJetonAcces(
    payload: JetonPayload,
  ): Promise<AuthenticatedUser | null> {
    if (payload?.token_type !== 'access' || !payload.jti) return null;
    let id: number;
    try {
      id = this.jetons.utilisateurDe(payload);
    } catch {
      return null;
    }
    const utilisateur = await this.prisma.utilisateur.findUnique({
      where: { id },
    });
    if (!utilisateur || !utilisateur.isActive || !utilisateur.isMember)
      return null;
    return this.rbac.utilisateurAuthentifie(utilisateur);
  }

  async moi(user: AuthenticatedUser) {
    return this.versApi(
      user.utilisateur,
      await this.rbac.rolesDeUn(user.utilisateur.id),
    );
  }

  /** Seules les informations personnelles sont modifiables ici (pas le matricule, ni le statut, ni les rôles). */
  async modifierProfil(user: AuthenticatedUser, dto: ModifierProfilDto) {
    const { telephone } = dto;
    const email = dto.email ? dto.email.toLowerCase() : dto.email;
    if (email && email !== user.utilisateur.email) {
      const pris = await this.prisma.utilisateur.findUnique({
        where: { email },
      });
      if (pris)
        throw new ErreurChamps({
          email: 'Cette adresse e-mail est déjà utilisée par un autre compte.',
        });
    }
    if (telephone && telephone !== user.utilisateur.telephone) {
      const pris = await this.prisma.utilisateur.findUnique({
        where: { telephone },
      });
      if (pris)
        throw new ErreurChamps({
          telephone: 'Un utilisateur avec ce téléphone existe déjà.',
        });
    }
    const utilisateur = await this.prisma.utilisateur.update({
      where: { id: user.utilisateur.id },
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        filiere: dto.filiere,
        niveau: dto.niveau === '' ? null : dto.niveau,
        genre: dto.genre,
        telephone: dto.telephone,
        email,
      },
    });
    return this.versApi(utilisateur, await this.rbac.rolesDeUn(utilisateur.id));
  }

  /** Photo de profil du membre connecté (image, 10 Mo max). */
  async changerPhoto(
    user: AuthenticatedUser,
    fichier: FichierEnvoye | undefined,
  ) {
    const erreurs = new ErreursFormulaire();
    verifierImage(erreurs, 'photo', fichier, { obligatoire: true });
    erreurs.leverSiErreurs();
    const ancienne = user.utilisateur.photo;
    const photo = await this.stockage.enregistrer(
      fichier!,
      'photos_membres',
      'image',
    );
    const utilisateur = await this.prisma.utilisateur.update({
      where: { id: user.utilisateur.id },
      data: { photo },
    });
    await this.stockage.supprimer(ancienne, 'image');
    return this.versApi(utilisateur, await this.rbac.rolesDeUn(utilisateur.id));
  }

  async retirerPhoto(user: AuthenticatedUser) {
    const ancienne = user.utilisateur.photo;
    const utilisateur = await this.prisma.utilisateur.update({
      where: { id: user.utilisateur.id },
      data: { photo: null },
    });
    await this.stockage.supprimer(ancienne, 'image');
    return this.versApi(utilisateur, await this.rbac.rolesDeUn(utilisateur.id));
  }

  async changerMotDePasse(user: AuthenticatedUser, dto: ChangerMotDePasseDto) {
    const ancien = dto.old_password ?? '';
    const nouveau = dto.new_password ?? '';
    if (!ancien || !nouveau)
      throw requeteInvalide(
        "Les champs 'old_password' et 'new_password' sont requis.",
      );
    const u = user.utilisateur;
    if (!(await verifierMotDePasse(ancien, u.password)))
      throw requeteInvalide('Ancien mot de passe incorrect.');
    if (await verifierMotDePasse(nouveau, u.password))
      throw requeteInvalide(
        "Le nouveau mot de passe doit être différent de l'ancien.",
      );
    const problemes = problemesMotDePasse(nouveau, [
      u.matricule ?? '',
      u.nom,
      u.prenom,
      u.telephone ?? '',
    ]);
    if (problemes.length)
      throw requeteInvalide(problemes.join(' '), { new_password: problemes });
    await this.prisma.utilisateur.update({
      where: { id: u.id },
      data: {
        password: await hacherMotDePasse(nouveau),
        passwordChanged: true,
      },
    });
    return { message: 'Mot de passe changé avec succès.' };
  }
}
