/**
 * Codes de permission, au format `module:action` (déjà en base et vérifiés par le front avec `can()`).
 * Un code ajouté ici est créé au démarrage de l'API (RbacSeedService) et par `pnpm db:seed`.
 */
const crud = <M extends string>(module: M) =>
  ({
    read: `${module}:read`,
    create: `${module}:create`,
    update: `${module}:update`,
    delete: `${module}:delete`,
  }) as const;

export const PermissionCodes = {
  members: crud('members'),
  roles: crud('roles'),
  permissions: crud('permissions'),
  news: crud('news'),
  events: crud('events'),
  galerie: crud('galerie'),
  resources: crud('resources'),
  reminders: crud('reminders'),
  archives: crud('archives'),
  prayerTimes: crud('prayer_times'),
  prayerSpaces: crud('prayer_spaces'),
  push: { send: 'push:send' },
  settings: { read: 'settings:read', update: 'settings:update' },
  journal: { read: 'journal:read' },
} as const;

const MODULES: Record<string, string> = {
  members: 'Membres',
  roles: 'Rôles',
  permissions: 'Permissions',
  news: 'Actualités',
  events: 'Événements',
  galerie: 'Galerie',
  resources: 'Bibliothèque',
  reminders: 'Rappels',
  archives: 'Archives',
  prayer_times: 'Horaires de prière',
  prayer_spaces: 'Espaces de prière',
};
const ACTIONS: Record<string, string> = {
  read: 'Lire',
  create: 'Créer',
  update: 'Modifier',
  delete: 'Supprimer',
};

/** Code → libellé affiché dans l'écran « Rôles et permissions ». */
export const PERMISSION_LABELS: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(MODULES).flatMap(([module, libelle]) =>
      Object.entries(ACTIONS).map(([action, verbe]) => [
        `${module}:${action}`,
        `${libelle} — ${verbe}`,
      ]),
    ),
  ),
  [PermissionCodes.push.send]:
    'Notifications — Envoyer une notification de test',
  [PermissionCodes.settings.read]: 'Paramètres — Lire',
  [PermissionCodes.settings.update]: 'Paramètres — Modifier',
  [PermissionCodes.journal.read]: "Journal d'activité — Lire",
};

/** Rôles créés d'office (`api_role.type`). Le rôle admin reçoit toutes les permissions. */
export const ROLES = {
  ETUDIANT: 'étudiant',
  ADMIN: 'admin',
  BUREAU: 'bureau',
  MODERATEUR: 'moderateur',
} as const;

/** Matricule du compte créé à l'installation (ne peut pas être supprimé). */
export const MATRICULE_SYSTEME = 'ADMIN001';
