// Tests de bout en bout : crée une base PostgreSQL temporaire, y applique les migrations,
// lance l'API compilée et vérifie les routes principales, les permissions et les règles métier.
// La base temporaire est supprimée à la fin ; aucune autre base n'est modifiée.
//
//   $env:TEST_DATABASE_URL = "postgresql://postgres:motdepasse@localhost:5432/postgres"
//   pnpm run build; pnpm test
//
// TEST_DATABASE_URL sert seulement à se connecter au serveur (l'utilisateur doit pouvoir créer une base).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { Client } = createRequire(import.meta.url)('pg');
const SERVEUR = process.env.TEST_DATABASE_URL || '';
if (!SERVEUR) throw new Error('Définissez TEST_DATABASE_URL (connexion à un serveur PostgreSQL de développement).');
const NOM_BASE = `ajemiua_e2e_${Date.now()}`;
const urlBase = new URL(SERVEUR);
urlBase.pathname = `/${NOM_BASE}`;
const DATABASE_URL = urlBase.toString();

async function sql(requete) {
  const client = new Client({ connectionString: SERVEUR });
  await client.connect();
  try {
    await client.query(requete);
  } finally {
    await client.end();
  }
}

const dir = mkdtempSync(join(tmpdir(), 'ajemiua-'));
const PORT = 8900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const env = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: String(PORT),
  UPLOAD_DIR: join(dir, 'uploads'),
  JWT_SECRET: 'test-secret-'.padEnd(40, 'x'),
  BCRYPT_ROUNDS: '4',
  CLOUDINARY_CLOUD_NAME: '',
  FIREBASE_SERVICE_ACCOUNT_JSON: '',
  DATABASE_URL,
};
let server;
const ADMIN_PWD = 'Admin!Secure2026';

async function api(method, path, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form) body = form;
  const res = await fetch(BASE + path, { method, headers, body });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

before(async () => {
  // Base temporaire : schéma appliqué par les migrations Prisma (migrate deploy)
  await sql(`CREATE DATABASE "${NOM_BASE}"`);
  const prisma = join('node_modules', 'prisma', 'build', 'index.js');
  execFileSync(process.execPath, ['--experimental-require-module', prisma, 'migrate', 'deploy'], { env, stdio: 'pipe' });
  execFileSync('node', ['dist/scripts/create-admin.js', '--matricule', 'ADMIN001', '--telephone', '0700000000'], {
    env: { ...env, ADMIN_PASSWORD: ADMIN_PWD },
  });
  server = spawn('node', ['dist/main.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    try { await fetch(BASE + '/api/actualites/'); return; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  throw new Error('Le serveur ne démarre pas :\n' + log);
});

after(async () => {
  server?.kill();
  await new Promise((r) => setTimeout(r, 300));
  rmSync(dir, { recursive: true, force: true });
  // Suppression de la seule base créée par ce test
  await sql(`DROP DATABASE IF EXISTS "${NOM_BASE}" WITH (FORCE)`);
});

const ctx = { routeAdmin: '/auth/admin/login/' };

test('connexion admin + profil + permissions', async () => {
  const bad = await api('POST', '/login/', { json: { matricule: 'ADMIN001', password: 'adminpassword' } });
  assert.equal(bad.status, 400, "l'ancien mot de passe par défaut ne doit plus marcher");
  const r = await api('POST', '/login/', { json: { matricule: 'ADMIN001', password: ADMIN_PWD } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.tokens.access && r.data.tokens.refresh);
  assert.equal(r.data.is_admin, true);
  ctx.admin = r.data.tokens;
  const me = await api('GET', '/user/', { token: ctx.admin.access });
  assert.equal(me.data.matricule, 'ADMIN001');
  const perms = await api('GET', '/user/permissions/', { token: ctx.admin.access });
  assert.ok(perms.data.includes('news:create') && perms.data.includes('push:send'));
});

test('refresh avec rotation + logout', async () => {
  const r = await api('POST', '/token/refresh/', { json: { refresh: ctx.admin.refresh } });
  assert.equal(r.status, 200);
  const reuse = await api('POST', '/token/refresh/', { json: { refresh: ctx.admin.refresh } });
  assert.equal(reuse.status, 401, 'un refresh déjà utilisé doit être refusé');
  ctx.admin = r.data;
  const out = await api('POST', '/logout/', { token: ctx.admin.access, json: { refresh: ctx.admin.refresh } });
  assert.equal(out.status, 205);
  const again = await api('POST', '/login/', { json: { matricule: 'ADMIN001', password: ADMIN_PWD } });
  ctx.admin = again.data.tokens;
});

/** Matricule généré attendu (AJM-IUA-26-0001) et rang d'un matricule (null s'il n'a pas ce format) */
const AA = String(new Date().getFullYear()).slice(-2);
const matricule = (n) => `AJM-IUA-${AA}-${String(n).padStart(4, '0')}`;
const rang = (m) => {
  const r = new RegExp(`^AJM-IUA-${AA}-(\\d{4})$`).exec(m ?? '');
  return r ? Number(r[1]) : null;
};

test('création de membre, matricule généré, 1re connexion, changement de mot de passe', async () => {
  const r = await api('POST', '/auth/admin/users/', {
    token: ctx.admin.access,
    json: { nom: 'Kone', prenom: 'Awa', telephone: '0102030405', filiere: 'Informatique', genre: 'F' },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.credentials.matricule, matricule(1));
  const r2 = await api('POST', '/auth/admin/users/', {
    token: ctx.admin.access,
    json: { nom: 'Traore', prenom: 'Ali', telephone: '0102030406', filiere: 'Informatique', genre: 'M' },
  });
  assert.equal(r2.data.credentials.matricule, matricule(2), 'le rang doit s\'incrémenter (bug B2)');
  ctx.member = r.data;
  const login = await api('POST', '/login/', { json: { matricule: matricule(1), password: 'Etudiant123' } });
  assert.equal(login.status, 200);
  assert.equal(login.data.password_change_required, true);
  ctx.student = login.data.tokens;
  const blocked = await api('GET', '/api/inscriptions-evenement/mine/', { token: ctx.student.access });
  assert.equal(blocked.status, 403, 'tant que le mot de passe par défaut n\'est pas changé');
  assert.equal(blocked.data.code, 'password_change_required');
  assert.equal((await api('GET', '/user/', { token: ctx.student.access })).status, 200);
  const weak = await api('POST', '/change-password/', { token: ctx.student.access, json: { old_password: 'Etudiant123', new_password: '123' } });
  assert.equal(weak.status, 400);
  const ok = await api('POST', '/change-password/', { token: ctx.student.access, json: { old_password: 'Etudiant123', new_password: 'MonNouveauMdp!26' } });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  const dup = await api('POST', '/auth/admin/users/', {
    token: ctx.admin.access,
    json: { nom: 'X', prenom: 'Y', telephone: '0102030405', filiere: 'Droit', genre: 'M' },
  });
  assert.equal(dup.status, 400);
});

test('un étudiant ne peut ni publier ni modifier son matricule (failles A2, A9)', async () => {
  const fd = new FormData();
  fd.append('titre', 'Test');
  const news = await api('POST', '/api/actualites/', { token: ctx.student.access, form: fd });
  assert.equal(news.status, 403);
  const rappel = await api('POST', '/api/rappel-islamique/', { token: ctx.student.access, json: { type: 'hadith', contenu_arabe: 'x' } });
  assert.equal(rappel.status, 403);
  const push = await api('POST', '/push/test/', { token: ctx.student.access, json: {} });
  assert.equal(push.status, 403);
  const me = await api('PATCH', '/user/', { token: ctx.student.access, json: { matricule: 'HACK', is_member: false, password_changed: false, nom: 'Koné' } });
  assert.equal(me.status, 200);
  assert.equal(me.data.matricule, ctx.member.credentials.matricule);
  assert.equal(me.data.is_member, true);
  assert.equal(me.data.nom, 'Koné');
  const members = await api('GET', '/auth/admin/users/', { token: ctx.student.access });
  assert.equal(members.status, 403);
});

test('archives protégées (faille A1)', async () => {
  const anon = await api('POST', '/api/archives/', { json: { titre: 'x', contenu: 'y', type: 'z' } });
  assert.equal(anon.status, 401);
  const list = await api('GET', '/api/archives/');
  assert.equal(list.status, 401);
  const admin = await api('POST', '/api/archives/', { token: ctx.admin.access, json: { titre: 'x', contenu: 'y', type: 'z' } });
  assert.equal(admin.status, 201);
});

test('actualité multipart avec image + PDF, liste publique', async () => {
  const fd = new FormData();
  fd.append('titre', 'Conférence');
  fd.append('contenu', 'Texte');
  fd.append('date', '2026-12-20');
  fd.append('type', 'annonce');
  fd.append('duree', 'jamais');
  fd.append('type_resource', 'pdf');
  fd.append('media', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'affiche.png');
  fd.append('fichiers_resource', new Blob(['%PDF-1.4'], { type: 'application/pdf' }), 'programme.pdf');
  const r = await api('POST', '/api/actualites/', { token: ctx.admin.access, form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.match(r.data.media, /\/media\/media_actualite\/affiche_/);
  assert.equal(r.data.pdfs.length, 1);
  assert.match(r.data.user_display, /^Admin Syst/);
  const missing = new FormData();
  missing.append('titre', 'Sans image');
  const bad = await api('POST', '/api/actualites/', { token: ctx.admin.access, form: missing });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.media && bad.data.contenu, JSON.stringify(bad.data));
  const pub = await api('GET', '/api/actualites/');
  assert.equal(pub.status, 200);
  assert.equal(pub.data.length, 1);
  const patch = new FormData();
  patch.append('titre', 'Conférence 2');
  const p = await api('PATCH', `/api/actualites/${r.data.id}/`, { token: ctx.admin.access, form: patch });
  assert.equal(p.status, 200, JSON.stringify(p.data));
  assert.equal(p.data.titre, 'Conférence 2');
  const file = await fetch(p.data.media);
  assert.equal(file.status, 200, 'le fichier local doit être servi sur /media/');
});

test('événements : visibilité, inscriptions, archivage', async () => {
  const mk = async (fields) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    return api('POST', '/api/evenements/', { token: ctx.admin.access, form: fd });
  };
  const futur = await mk({ titre: 'Iftar', description: 'd', date: '2099-03-01', date_debut: '2099-03-01T18:00', type: 'social', timezone: 'Africa/Abidjan', lieu_lat: '5.3', lieu_lng: '-4.0' });
  assert.equal(futur.status, 201, JSON.stringify(futur.data));
  assert.equal(futur.data.date_debut, '2099-03-01T18:00:00.000Z', 'heure locale Abidjan = UTC');
  assert.equal(futur.data.lieu_lat, '5.300000');
  const passe = await mk({ titre: 'Ancien', description: 'd', date: '2020-01-01', type: 'social' });
  assert.equal(passe.data.statut, 'archive');
  const prive = await mk({ titre: 'Bureau', description: 'd', date: '2099-01-01', type: 'interne', visibilite: 'prive' });
  const pub = await api('GET', '/api/evenements/');
  assert.deepEqual(pub.data.map((e) => e.id), [futur.data.id]);
  const all = await api('GET', '/api/evenements/', { token: ctx.admin.access });
  assert.equal(all.data.length, 3);
  const hidden = await api('GET', `/api/evenements/${prive.data.id}/`);
  assert.equal(hidden.status, 404);

  const anon = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: futur.data.id, nom_complet: 'Invité', email: 'a@b.ci' } });
  assert.equal(anon.status, 201, JSON.stringify(anon.data));
  const dupAnon = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: futur.data.id, nom_complet: 'Invité', email: 'A@b.ci' } });
  assert.equal(dupAnon.status, 400);
  const me = await api('POST', '/api/inscriptions-evenement/', { token: ctx.student.access, json: { evenement: futur.data.id } });
  assert.equal(me.status, 201);
  assert.equal(me.data.user_matricule, ctx.member.credentials.matricule);
  const closed = await api('POST', '/api/inscriptions-evenement/', { token: ctx.student.access, json: { evenement: passe.data.id } });
  assert.equal(closed.status, 400);
  const mine = await api('GET', '/api/inscriptions-evenement/mine/', { token: ctx.student.access });
  assert.equal(mine.data.length, 1);
  const list = await api('GET', `/api/inscriptions-evenement/?evenement=${futur.data.id}`, { token: ctx.admin.access });
  assert.equal(list.data.length, 2);
  const forbidden = await api('GET', '/api/inscriptions-evenement/', { token: ctx.student.access });
  assert.equal(forbidden.status, 403);
  const ev = await api('GET', `/api/evenements/${futur.data.id}/`);
  assert.equal(ev.data.inscriptions_count, 2);
  const stats = await api('GET', '/api/dashboard-stats/', { token: ctx.admin.access });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.events, 2);
});

test('fonctions du bureau : brouillons, places, e-mail, photo, réinitialisation, iqama', async () => {
  const png = () => new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' });
  const admin = ctx.admin.access;

  // Événement en brouillon, 1 place
  const fd = new FormData();
  for (const [k, v] of Object.entries({ titre: 'Atelier', description: 'd', date: '2099-05-01', type: 'formation', statut: 'brouillon', places: '1' }))
    fd.append(k, v);
  const ev = await api('POST', '/api/evenements/', { token: admin, form: fd });
  assert.equal(ev.status, 201, JSON.stringify(ev.data));
  assert.equal(ev.data.statut, 'brouillon');
  assert.equal(ev.data.places, 1);
  assert.equal(ev.data.published_at, null);
  assert.equal((await api('GET', `/api/evenements/${ev.data.id}/`)).status, 404, 'brouillon caché au public');
  const publie = await api('PATCH', `/api/evenements/${ev.data.id}/`, { token: admin, json: { statut: 'active' } });
  assert.equal(publie.data.statut, 'active');
  assert.ok(publie.data.published_at, 'date de publication posée');
  const i1 = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: ev.data.id, nom_complet: 'A', email: 'x@y.ci' } });
  assert.equal(i1.status, 201, JSON.stringify(i1.data));
  const plein = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: ev.data.id, nom_complet: 'B', email: 'z@y.ci' } });
  assert.equal(plein.status, 400);
  assert.match(plein.data.detail, /plus de place/);
  assert.equal((await api('GET', `/api/evenements/${ev.data.id}/`)).data.places_restantes, 0);
  await api('PATCH', `/api/evenements/${ev.data.id}/`, { token: admin, json: { places: null, inscriptions_ouvertes: false } });
  const ferme = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: ev.data.id, nom_complet: 'B', email: 'z@y.ci' } });
  assert.equal(ferme.status, 400);
  assert.match(ferme.data.detail, /fermées/);
  assert.equal((await api('PATCH', `/api/evenements/${ev.data.id}/`, { token: admin, json: { places: 0 } })).status, 400);

  // Actualité en brouillon
  const fa = new FormData();
  for (const [k, v] of Object.entries({ titre: 'Brouillon', contenu: 'c', date: '2026-12-18', type: 'annonce', statut: 'brouillon' })) fa.append(k, v);
  fa.append('media', png(), 'a.png');
  const ac = await api('POST', '/api/actualites/', { token: admin, form: fa });
  assert.equal(ac.status, 201, JSON.stringify(ac.data));
  assert.equal(ac.data.statut, 'brouillon');
  assert.ok(!(await api('GET', '/api/actualites/')).data.some((a) => a.id === ac.data.id), 'brouillon absent de la liste publique');
  assert.equal((await api('GET', `/api/actualites/${ac.data.id}/`)).status, 404);
  assert.ok((await api('GET', '/api/actualites/', { token: admin })).data.some((a) => a.id === ac.data.id));

  // Membre avec e-mail, doublon refusé
  const m = await api('POST', '/auth/admin/users/', {
    token: admin,
    json: { nom: 'Bamba', prenom: 'Sali', telephone: '0102030499', filiere: 'Communication', genre: 'F', email: 'Sali@Example.com' },
  });
  assert.equal(m.status, 201, JSON.stringify(m.data));
  assert.equal(m.data.user.email, 'sali@example.com');
  const doublon = await api('PATCH', `/auth/admin/users/${ctx.member.user.id}/`, { token: admin, json: { email: 'SALI@example.com' } });
  assert.equal(doublon.status, 400);
  assert.ok(doublon.data.email, JSON.stringify(doublon.data));

  // Réinitialisation du mot de passe par le bureau
  const mat = m.data.credentials.matricule;
  const l1 = await api('POST', '/login/', { json: { matricule: mat, password: 'Etudiant123' } });
  await api('POST', '/change-password/', { token: l1.data.tokens.access, json: { old_password: 'Etudiant123', new_password: 'Nouveau!Mdp2026' } });
  const reset = await api('POST', `/auth/admin/users/${m.data.user.id}/reset-password/`, { token: admin, json: {} });
  assert.equal(reset.status, 200, JSON.stringify(reset.data));
  assert.equal(reset.data.credentials.password, 'Etudiant123');
  assert.equal((await api('POST', '/token/refresh/', { json: { refresh: l1.data.tokens.refresh } })).status, 401, 'sessions fermées');
  const l2 = await api('POST', '/login/', { json: { matricule: mat, password: 'Etudiant123' } });
  assert.equal(l2.status, 200);
  assert.equal(l2.data.password_change_required, true);
  const soiMeme = await api('POST', '/auth/admin/users/1/reset-password/', { token: admin, json: {} });
  assert.equal(soiMeme.status, 400);

  // Photo de profil (membre connecté) puis retrait par le bureau
  await api('POST', '/change-password/', { token: l2.data.tokens.access, json: { old_password: 'Etudiant123', new_password: 'Autre!Mdp2026' } });
  const fp = new FormData();
  fp.append('photo', png(), 'moi.png');
  const photo = await api('POST', '/user/photo/', { token: l2.data.tokens.access, form: fp });
  assert.equal(photo.status, 200, JSON.stringify(photo.data));
  assert.match(photo.data.photo, /\/media\/photos_membres\/moi_/);
  const sansFichier = await api('POST', '/user/photo/', { token: l2.data.tokens.access, form: new FormData() });
  assert.equal(sansFichier.status, 400);
  const retrait = await api('DELETE', `/auth/admin/users/${m.data.user.id}/photo/`, { token: admin });
  assert.equal(retrait.data.photo, null);

  // Iqama, Jumu'a et adhan par prière
  const h = await api('POST', '/api/prayer-times/', {
    token: admin,
    json: { effective_date: '2099-01-01', fajr: '05:10', dhuhr: '12:30', asr: '15:50', maghrib: '18:25', isha: '19:40', fajr_iqama: '05:25', jumua: '13:15', isha_iqama: '', adhan_prieres: ['fajr', 'maghrib'] },
  });
  assert.equal(h.status, 201, JSON.stringify(h.data));
  assert.equal(h.data.fajr_iqama, '05:25');
  assert.equal(h.data.isha_iqama, null);
  assert.deepEqual(h.data.adhan_prieres, ['fajr', 'maghrib']);
  const actuel = await api('GET', '/api/prayer-times/current/');
  assert.equal(actuel.data.jumua, '13:15');
  const mauvais = await api('PATCH', `/api/prayer-times/${h.data.id}/`, { token: admin, json: { adhan_prieres: ['tahajjud'] } });
  assert.equal(mauvais.status, 400);
  await api('DELETE', `/api/prayer-times/${h.data.id}/`, { token: admin });
});

test('ressources : brouillons masqués au public (A10)', async () => {
  const fd = new FormData();
  fd.append('titre', 'Tajwid 1');
  fd.append('type', 'pdf');
  fd.append('categorie', 'tajwid');
  fd.append('statut', 'brouillon');
  fd.append('fichiers', new Blob(['%PDF'], { type: 'application/pdf' }), 'cours.pdf');
  const r = await api('POST', '/api/ressourceislamique/', { token: ctx.admin.access, form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.files.length, 1);
  const badExt = new FormData();
  badExt.append('titre', 'Audio');
  badExt.append('type', 'audio');
  badExt.append('fichiers', new Blob(['x']), 'son.wav');
  assert.equal((await api('POST', '/api/ressourceislamique/', { token: ctx.admin.access, form: badExt })).status, 400);
  assert.equal((await api('GET', '/api/ressourceislamique/')).data.length, 0);
  const all = await api('GET', '/api/ressourceislamique/', { token: ctx.admin.access });
  assert.equal(all.data[0].files_count, 1);
});

test('horaires et espaces de prière', async () => {
  const t = await api('POST', '/api/prayer-times/', {
    token: ctx.admin.access,
    json: { effective_date: '2026-12-15', fajr: '5:10', dhuhr: '12:30', asr: '15:45', maghrib: '18:20', isha: '19:35' },
  });
  assert.equal(t.status, 201, JSON.stringify(t.data));
  assert.equal(t.data.fajr, '05:10');
  const cur = await api('GET', '/api/prayer-times/current/');
  assert.equal(cur.data.id, t.data.id);
  const s = await api('POST', '/api/prayer-spaces/', {
    token: ctx.admin.access,
    json: { name: 'Mosquée', campus: 'Cocody', location: 'Bât. A', facilities: ['ablutions'], images: [] },
  });
  assert.equal(s.status, 201, JSON.stringify(s.data));
  assert.deepEqual(s.data.facilities, ['ablutions']);
});

test('RBAC : rôle bureau avec permissions événements (bug B5)', async () => {
  const roles = await api('GET', '/api/roles/', { token: ctx.admin.access });
  const bureau = roles.data.find((r) => r.type === 'bureau');
  const perms = await api('GET', '/api/permissions/', { token: ctx.admin.access });
  const evCreate = perms.data.find((p) => p.code === 'events:create');
  const rp = await api('POST', '/api/role-permissions/', { token: ctx.admin.access, json: { role: bureau.id, permission: evCreate.id } });
  assert.equal(rp.status, 201);
  const dup = await api('POST', '/api/role-permissions/', { token: ctx.admin.access, json: { role: bureau.id, permission: evCreate.id } });
  assert.equal(dup.status, 400);
  const etu = roles.data.find((r) => r.type === 'étudiant');
  const upd = await api('PATCH', `/auth/admin/users/${ctx.member.user.id}/`, { token: ctx.admin.access, json: { roles_ids: [etu.id, bureau.id] } });
  assert.equal(upd.status, 200, JSON.stringify(upd.data));
  assert.equal(upd.data.roles.length, 2);
  const fd = new FormData();
  fd.append('titre', 'Réunion');
  fd.append('description', 'd');
  fd.append('date', '2099-05-01');
  fd.append('type', 'interne');
  const ev = await api('POST', '/api/evenements/', { token: ctx.student.access, form: fd });
  assert.equal(ev.status, 201, 'le bureau peut maintenant créer un événement');
  const self = await api('PATCH', `/auth/admin/users/${ctx.member.user.id}/`, { token: ctx.student.access, json: { roles_ids: [] } });
  assert.equal(self.status, 403);
});

test('import CSV de membres', async () => {
  const csv = 'nom;prenom;telephone;filiere;genre\nYao;Jean;0711111111;Droit;M\n;;;;\nBamba;Fatou;0722222222;Droit;F\nSansTel;X;;Droit;M\n';
  const fd = new FormData();
  fd.append('file', new Blob([csv], { type: 'text/csv' }), 'membres.csv');
  const r = await api('POST', '/auth/admin/users/import-excel/', { token: ctx.admin.access, form: fd });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.created_count, 2);
  assert.equal(r.data.error_count, 1);
  const rangs = r.data.created.map((c) => rang(c.credentials.matricule)).sort((a, b) => a - b);
  assert.equal(rangs[1], rangs[0] + 1, 'deux matricules qui se suivent');
});

test('suppression de membre et compte désactivé', async () => {
  const users = await api('GET', '/auth/admin/users/', { token: ctx.admin.access });
  const target = users.data.find((u) => u.nom === 'Traore');
  const off = await api('PATCH', `/auth/admin/users/${target.id}/`, { token: ctx.admin.access, json: { is_member: false } });
  assert.equal(off.data.is_member, false);
  const login = await api('POST', '/login/', { json: { matricule: target.matricule, password: 'Etudiant123' } });
  assert.equal(login.status, 403);
  const del = await api('DELETE', `/auth/admin/users/${target.id}/`, { token: ctx.admin.access });
  assert.equal(del.status, 204);
  const reuse = await api('POST', '/auth/admin/users/', {
    token: ctx.admin.access,
    json: { nom: 'Nouveau', prenom: 'N', telephone: '0799999999', filiere: 'Informatique', genre: 'M' },
  });
  const plusGrand = Math.max(...users.data.map((u) => rang(u.matricule) ?? 0));
  assert.equal(reuse.data.credentials.matricule, matricule(plusGrand + 1), 'un matricule supprimé ne doit pas être réattribué');
});

test('jeton invalide → 401 même sur une route publique', async () => {
  const r = await api('GET', '/api/actualites/', { token: 'abc' });
  assert.equal(r.status, 401);
});

test('racine /api/ et modification de /api/userroles/', async () => {
  const root = await api('GET', '/api/');
  assert.equal(root.status, 200);
  assert.ok(root.data.actualites.endsWith('/api/actualites/'));
  const links = await api('GET', '/api/userroles/', { token: ctx.admin.access });
  const roles = await api('GET', '/api/roles/', { token: ctx.admin.access });
  const target = (await api('GET', '/auth/admin/users/', { token: ctx.admin.access })).data.find((u) => u.nom === 'Nouveau');
  const link = links.data.find((l) => l.user === target.id);
  const moderateur = roles.data.find((r) => r.type === 'moderateur');
  const r = await api('PATCH', `/api/userroles/${link.id}/`, { token: ctx.admin.access, json: { role: moderateur.id } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const user = await api('GET', `/auth/admin/users/${target.id}/`, { token: ctx.admin.access });
  assert.deepEqual(user.data.roles.map((x) => x.type), ['moderateur']);
});

test('paramètres : lecture publique limitée, modification, effets sur les comptes et les sessions', async () => {
  const admin = ctx.admin.access;
  const pub = await api('GET', '/api/parametres/publics/');
  assert.equal(pub.status, 200, JSON.stringify(pub.data));
  assert.equal(pub.data.sigle, 'AJEMIUA');
  assert.equal(pub.data.mot_de_passe_initial, undefined, 'rien de sensible en public');
  assert.equal((await api('GET', '/api/parametres/')).status, 401);
  assert.equal((await api('GET', '/api/parametres/', { token: ctx.student.access })).status, 403);

  const bad = await api('PATCH', '/api/parametres/', { token: admin, json: { mot_de_passe_initial: 'court', tentatives_max: 3 } });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.mot_de_passe_initial);
  const dates = await api('PATCH', '/api/parametres/', { token: admin, json: { rentree: '2026-09-15', fin_annee: '2026-07-01' } });
  assert.equal(dates.status, 400);

  const ok = await api('PATCH', '/api/parametres/', {
    token: admin,
    json: { telephone: '0700112233', mot_de_passe_initial: 'Bienvenue2026', tentatives_max: 3, duree_session_jours: 7, rentree: '2026-09-15', fin_annee: '2027-07-01' },
  });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(ok.data.rentree, '2026-09-15');
  assert.equal(ok.data.notif_evenement, true, 'les champs absents ne changent pas');

  const m = await api('POST', '/auth/admin/users/', { token: admin, json: { nom: 'Prefixe', prenom: 'P', telephone: '0744444444', filiere: 'Droit', genre: 'M' } });
  assert.ok(rang(m.data.credentials.matricule), m.data.credentials.matricule);
  assert.equal(m.data.credentials.password, 'Bienvenue2026');

  // Blocage après 3 échecs : même le bon mot de passe est refusé, puis la réinitialisation débloque.
  // (connexion admin : compteur de requêtes distinct de /login/)
  const essai = (password) => api('POST', ctx.routeAdmin, { json: { matricule: m.data.credentials.matricule, password } });
  for (let i = 0; i < 3; i++) assert.equal((await essai('faux-mot-de-passe')).status, 400);
  const bloque = await essai('Bienvenue2026');
  assert.equal(bloque.status, 429);
  assert.match(bloque.data.detail, /^Trop de tentatives\. Réessaie dans 15 min/);
  const reset = await api('POST', `/auth/admin/users/${m.data.user.id}/reset-password/`, { token: admin, json: {} });
  assert.equal(reset.status, 200);
  const debloque = await essai('Bienvenue2026');
  assert.equal(debloque.status, 400, 'débloqué : refusé seulement parce que ce membre n’est pas admin');
  assert.equal(debloque.data.detail, "Vous n'êtes pas autorisé.");
  await api('PATCH', '/api/parametres/', { token: admin, json: { mot_de_passe_initial: null } });
});

test("demandes d'adhésion : envoi public, validation, refus, fermeture, compte immédiat", async () => {
  const admin = ctx.admin.access;
  const corps = { nom: 'Bamba', prenom: 'Aïcha', telephone: '07 58 21 44 90', email: 'Aicha@Mail.ci', filiere: 'Informatique', niveau: 'Licence 2', genre: 'F', consentement: true };
  const envoyer = (json) => api('POST', '/api/adhesions/', { json });
  assert.ok((await envoyer({ ...corps, consentement: false })).data.consentement);
  assert.ok((await envoyer({ ...corps, telephone: 'abc' })).data.telephone);
  const r = await envoyer(corps);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.statut, 'en_attente');
  assert.equal(r.data.credentials, undefined);
  assert.equal((await envoyer(corps)).status, 400, 'une seule demande en attente par numéro');

  assert.equal((await api('GET', '/api/adhesions/')).status, 401);
  assert.equal((await api('GET', '/api/adhesions/', { token: ctx.student.access })).status, 403);
  const [d] = (await api('GET', '/api/adhesions/?statut=en_attente', { token: admin })).data;
  assert.equal(d.telephone, '0758214490');
  // Deux validations en même temps : un seul compte créé
  const deux = await Promise.all([1, 2].map(() => api('POST', `/api/adhesions/${d.id}/valider/`, { token: admin })));
  assert.deepEqual(deux.map((x) => x.status).sort(), [200, 400]);
  const v = deux.find((x) => x.status === 200);
  assert.ok(rang(v.data.credentials.matricule), v.data.credentials.matricule);
  assert.equal(v.data.demande.matricule, v.data.credentials.matricule);
  assert.equal((await envoyer(corps)).status, 400, 'un compte existe déjà');

  await envoyer({ ...corps, prenom: 'Refus', telephone: '0101010101', email: null });
  const [d2] = (await api('GET', '/api/adhesions/?statut=en_attente', { token: admin })).data;
  const refus = await api('POST', `/api/adhesions/${d2.id}/refuser/`, { token: admin, json: { motif: 'Pas étudiant de l’IUA' } });
  assert.equal(refus.status, 200, JSON.stringify(refus.data));
  assert.equal(refus.data.statut, 'refusee');
  assert.equal((await api('POST', `/api/adhesions/${d2.id}/valider/`, { token: admin })).status, 400);

  await api('PATCH', '/api/parametres/', { token: admin, json: { validation_demandes: false } });
  const direct = await envoyer({ ...corps, prenom: 'Direct', telephone: '0102020202', email: null });
  assert.equal(direct.data.statut, 'validee', JSON.stringify(direct.data));
  assert.ok(direct.data.credentials.matricule);
  await api('PATCH', '/api/parametres/', { token: admin, json: { validation_demandes: true, adhesions_ouvertes: false } });
  assert.equal((await envoyer({ ...corps, telephone: '0103030303', email: null })).status, 400);
  await api('PATCH', '/api/parametres/', { token: admin, json: { adhesions_ouvertes: true } });
});

test('billets : code unique, pointage, mauvais événement, correction à la main', async () => {
  const admin = ctx.admin.access;
  const liste = (await api('GET', '/api/inscriptions-evenement/', { token: admin })).data;
  const billet = liste.find((i) => i.nom_complet === 'Invité');
  assert.match(billet.code, /^[A-Z2-9]{10}$/);
  assert.equal(billet.presence, null);
  const mien = (await api('GET', '/api/inscriptions-evenement/mine/', { token: ctx.student.access })).data[0];
  assert.ok(mien.code && mien.code !== billet.code);

  const pointer = (json, token = admin) => api('POST', '/api/inscriptions-evenement/pointer/', { token, json });
  assert.equal((await pointer({ code: billet.code }, ctx.student.access)).status, 403);
  assert.equal((await pointer({ code: 'INCONNU234' })).status, 404);
  assert.equal((await pointer({ code: billet.code, evenement: 999999 })).status, 400);
  const p = await pointer({ code: billet.code.toLowerCase(), evenement: billet.evenement });
  assert.equal(p.status, 200, JSON.stringify(p.data));
  assert.equal(p.data.deja_pointe, false);
  assert.equal(p.data.inscription.presence, 'present');
  assert.equal((await pointer({ code: billet.code })).data.deja_pointe, true);

  const marquer = (presence) => api('PATCH', `/api/inscriptions-evenement/${billet.id}/presence/`, { token: admin, json: { presence } });
  assert.equal((await marquer('absent')).data.presence, 'absent');
  assert.equal((await marquer('peut-être')).status, 400);
  const efface = await marquer(null);
  assert.equal(efface.data.presence, null, JSON.stringify(efface.data));
  assert.equal(efface.data.pointe_le, null);

  // Carte de membre : son QR porte le matricule ; l'événement doit être précisé
  const matricule = ctx.member.credentials.matricule;
  assert.equal((await pointer({ code: matricule })).status, 400);
  const carte = await pointer({ code: matricule.toLowerCase(), evenement: mien.evenement });
  assert.equal(carte.status, 200, JSON.stringify(carte.data));
  assert.equal(carte.data.inscription.id, mien.id);
  assert.equal((await pointer({ code: matricule, evenement: billet.evenement === mien.evenement ? 999999 : billet.evenement })).status, 404);
});

test('carte de membre : niveau du membre, président et année dans les paramètres publics', async () => {
  const admin = ctx.admin.access;
  const p = await api('PATCH', '/api/parametres/', { token: admin, json: { nom_president: 'I. Ouattara', annee_universitaire: '2026-2027' } });
  assert.equal(p.status, 200, JSON.stringify(p.data));
  const pub = (await api('GET', '/api/parametres/publics/')).data;
  assert.equal(pub.nom_president, 'I. Ouattara');
  assert.equal(pub.annee_universitaire, '2026-2027');
  const m = await api('PATCH', `/auth/admin/users/${ctx.member.user.id}/`, { token: admin, json: { niveau: 'Licence 3' } });
  assert.equal(m.status, 200, JSON.stringify(m.data));
  assert.equal(m.data.niveau, 'Licence 3');
  const moi = await api('GET', '/user/', { token: ctx.student.access });
  assert.equal(moi.data.niveau, 'Licence 3');
});

test('mise en ligne programmée : invisible du public avant l’heure, visible après', async () => {
  const admin = ctx.admin.access;
  const bientot = new Date(Date.now() + 3000).toISOString();
  const fa = new FormData();
  for (const [k, v] of Object.entries({ titre: 'Programmée', contenu: 'c', date: '2026-12-20', type: 'annonce', programme_le: bientot })) fa.append(k, v);
  fa.append('media', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'a.png');
  const a = await api('POST', '/api/actualites/', { token: admin, form: fa });
  assert.equal(a.status, 201, JSON.stringify(a.data));
  assert.equal(a.data.programme_le, bientot);
  const fe = new FormData();
  for (const [k, v] of Object.entries({ titre: 'Prog', description: 'd', date: '2099-05-01', type: 'social', programme_le: bientot })) fe.append(k, v);
  const e = await api('POST', '/api/evenements/', { token: admin, form: fe });
  assert.equal(e.status, 201, JSON.stringify(e.data));

  const visible = async () => [
    (await api('GET', '/api/actualites/')).data.some((x) => x.id === a.data.id),
    (await api('GET', '/api/evenements/')).data.some((x) => x.id === e.data.id),
  ];
  assert.deepEqual(await visible(), [false, false]);
  assert.equal((await api('GET', `/api/actualites/${a.data.id}/`)).status, 404);
  assert.equal((await api('GET', `/api/evenements/${e.data.id}/`)).status, 404);
  const tot = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: e.data.id, nom_complet: 'Trop tôt', email: 't@t.ci' } });
  assert.equal(tot.status, 400, 'pas d’inscription avant la mise en ligne');
  assert.ok((await api('GET', '/api/actualites/', { token: admin })).data.some((x) => x.id === a.data.id), 'le bureau la voit');
  await new Promise((r) => setTimeout(r, 3200));
  assert.deepEqual(await visible(), [true, true]);

  const tard = new FormData();
  tard.append('programme_le', '');
  const vide = await api('PATCH', `/api/actualites/${a.data.id}/`, { token: admin, form: tard });
  assert.equal(vide.data.programme_le, null, JSON.stringify(vide.data));
  ctx.programmee = a.data.id;
});

test('maquette : entrée libre, rappels datés, signalements, téléchargements, albums, rôles', async () => {
  const admin = ctx.admin.access;
  const formulaire = (champs) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(champs)) fd.append(k, v);
    return fd;
  };

  // Événement en entrée libre, puis inscriptions qui ouvrent plus tard (« Bientôt »)
  const e = await api('POST', '/api/evenements/', {
    token: admin,
    form: formulaire({ titre: 'Conférence libre', description: 'd', date: '2099-03-01', type: 'conference', mode_inscription: 'libre', intervenant: 'Adama Sanogo' }),
  });
  assert.equal(e.status, 201, JSON.stringify(e.data));
  assert.equal(e.data.mode_inscription, 'libre');
  assert.equal(e.data.intervenant, 'Adama Sanogo');
  const libre = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: e.data.id, nom_complet: 'Visiteur', email: 'v@v.ci' } });
  assert.equal(libre.status, 400);
  assert.match(libre.data.detail, /Entrée libre/);
  const plusTard = new Date(Date.now() + 86_400_000).toISOString();
  const b = await api('PATCH', `/api/evenements/${e.data.id}/`, {
    token: admin,
    form: formulaire({ mode_inscription: 'inscription', ouverture_inscriptions: plusTard }),
  });
  assert.equal(b.data.ouverture_inscriptions, plusTard, JSON.stringify(b.data));
  const bientot = await api('POST', '/api/inscriptions-evenement/', { json: { evenement: e.data.id, nom_complet: 'Visiteur', email: 'v@v.ci' } });
  assert.equal(bientot.status, 400);
  assert.match(bientot.data.detail, /ouvrent le/);
  assert.equal((await api('DELETE', `/api/evenements/${e.data.id}/`, { token: admin })).status, 204);

  // Actualité : nouvel envoi de la notification, durée « 1 mois »
  const fa = formulaire({ titre: 'Collecte', contenu: 'c', date: '2026-12-20', type: 'Solidarité', duree: '1 mois' });
  fa.append('media', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'a.png');
  const a = await api('POST', '/api/actualites/', { token: admin, form: fa });
  assert.equal(a.status, 201, JSON.stringify(a.data));
  assert.equal(a.data.duree, '1 mois');
  const n = await api('POST', `/api/actualites/${a.data.id}/notifier/`, { token: admin });
  assert.equal(n.status, 200, JSON.stringify(n.data));
  assert.ok(n.data.notifiee_le);
  assert.equal((await api('POST', `/api/actualites/${a.data.id}/notifier/`, { token: ctx.student.access })).status, 403);
  assert.equal((await api('DELETE', `/api/actualites/${a.data.id}/`, { token: admin })).status, 204);

  // Rappels datés : un par jour
  const r1 = await api('POST', '/api/rappel-islamique/', {
    token: admin,
    json: { titre: 'La patience', contenu_arabe: 'وَاصْبِرْ', type: 'Verset Coranique', source: 'Coran 2:153', date_prevue: '2099-01-02', heure_notification: '6:30' },
  });
  assert.equal(r1.status, 201, JSON.stringify(r1.data));
  assert.equal(r1.data.date_prevue, '2099-01-02');
  assert.equal(r1.data.heure_notification, '06:30');
  const r2 = await api('POST', '/api/rappel-islamique/', {
    token: admin,
    json: { contenu_arabe: 'x', type: 'Doua', date_prevue: '2099-01-02' },
  });
  assert.equal(r2.status, 400);
  assert.ok(r2.data.date_prevue, JSON.stringify(r2.data));
  assert.equal((await api('DELETE', `/api/rappel-islamique/${r1.data.id}/`, { token: admin })).status, 204);

  // Signalement d'un espace de prière depuis le site
  const s = await api('POST', '/api/signalements-espaces/', { json: { nom: 'Salle C', lieu: 'Bâtiment C', contact: '0700000000' } });
  assert.equal(s.status, 201, JSON.stringify(s.data));
  assert.equal((await api('GET', '/api/signalements-espaces/')).status, 401);
  const liste = await api('GET', '/api/signalements-espaces/', { token: admin });
  assert.equal(liste.data[0].statut, 'nouveau');
  const traite = await api('PATCH', `/api/signalements-espaces/${s.data.id}/`, { token: admin, json: { statut: 'traite' } });
  assert.equal(traite.data.statut, 'traite');

  // Téléchargements d'une ressource publiée (pas d'un brouillon)
  const fr = formulaire({ titre: 'Fiqh 1', type: 'pdf', categorie: 'fiqh' });
  fr.append('fichiers', new Blob(['%PDF'], { type: 'application/pdf' }), 'fiqh.pdf');
  const res = await api('POST', '/api/ressourceislamique/', { token: admin, form: fr });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  assert.equal(res.data.telechargements, 0);
  assert.equal((await api('POST', `/api/ressourceislamique/${res.data.id}/telechargement/`)).data.telechargements, 1);
  assert.equal((await api('POST', `/api/ressourceislamique/${res.data.id}/telechargement/`)).data.telechargements, 2);
  const brouillon = (await api('GET', '/api/ressourceislamique/', { token: admin })).data.find((x) => x.statut === 'brouillon');
  assert.equal((await api('POST', `/api/ressourceislamique/${brouillon.id}/telechargement/`)).status, 404);

  // Galerie : album, catégorie, date et durée
  const fg = formulaire({ titre: 'Remise', type: 'photo', album: 'Remise des diplômes 2026', categorie: 'Remises de diplômes', date_prise: '2026-12-02', a_la_une: 'true' });
  fg.append('image', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'g.png');
  const g = await api('POST', '/api/galerie/', { token: admin, form: fg });
  assert.equal(g.status, 201, JSON.stringify(g.data));
  assert.equal(g.data.album, 'Remise des diplômes 2026');
  assert.equal(g.data.date_prise, '2026-12-02');
  assert.equal(g.data.a_la_une, true);

  // Rôle avec description
  const role = await api('POST', '/api/roles/', { token: admin, json: { type: 'tresorier', description: 'Gère la trésorerie' } });
  assert.equal(role.status, 201, JSON.stringify(role.data));
  assert.equal(role.data.description, 'Gère la trésorerie');

  // Méthode de calcul des horaires
  const h = await api('POST', '/api/prayer-times/', {
    token: admin,
    json: { effective_date: '2099-01-01', fajr: '05:03', dhuhr: '12:14', asr: '15:34', maghrib: '18:07', isha: '19:17', methode_calcul: 'egypte', is_active: false },
  });
  assert.equal(h.status, 201, JSON.stringify(h.data));
  assert.equal(h.data.methode_calcul, 'egypte');
});

test("journal d'activité : actions du bureau, sans lectures ni mots de passe", async () => {
  const admin = ctx.admin.access;
  assert.equal((await api('DELETE', `/api/actualites/${ctx.programmee}/`, { token: admin })).status, 204);
  assert.equal((await api('GET', '/api/journal/', { token: ctx.student.access })).status, 403);
  const j = await api('GET', '/api/journal/', { token: admin });
  assert.equal(j.status, 200, JSON.stringify(j.data));
  const [dernier] = j.data.resultats;
  assert.equal(dernier.action, 'supprimer');
  assert.equal(dernier.module, 'news');
  assert.equal(dernier.libelle, 'Programmée', 'le nom est gardé après suppression');
  assert.match(dernier.acteur, /^Admin/);
  const membres = (await api('GET', '/api/journal/?module=members', { token: admin })).data.resultats;
  for (const action of ['valider', 'refuser', 'reinitialiser', 'creer'])
    assert.ok(membres.some((l) => l.action === action), action);
  assert.ok(membres.every((l) => l.module === 'members'));
  assert.ok(!JSON.stringify(j.data).includes('Bienvenue2026'));
  const p2 = await api('GET', '/api/journal/?page=2', { token: admin });
  assert.ok(p2.data.resultats.every((l) => l.id < j.data.resultats.at(-1).id));
});

test('déconnecter tout le monde', async () => {
  const r = await api('POST', '/api/parametres/deconnecter-tous/', { token: ctx.admin.access });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.sessions >= 1);
  const refresh = await api('POST', '/token/refresh/', { json: { refresh: ctx.admin.refresh } });
  assert.equal(refresh.status, 401);
});
