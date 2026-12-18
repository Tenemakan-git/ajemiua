/**
 * Crée (ou réinitialise) un compte administrateur (aucun compte n'est créé automatiquement).
 *
 *   pnpm run create-admin -- --matricule ADMIN001 --nom Admin --prenom Systeme --telephone 0700000000
 *
 * Le mot de passe est demandé au clavier (ou lu dans la variable ADMIN_PASSWORD).
 */
import { createInterface } from 'readline/promises';
import { parseArgs } from 'util';
import { hacherMotDePasse, problemesMotDePasse } from 'src/auth/mot-de-passe';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { ROLES } from 'src/shared/constants/permission-codes';
import { demarrerContexte, terminer } from './outils';

async function demander(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const reponse = await rl.question(question);
  rl.close();
  return reponse.trim();
}

async function main() {
  const { values } = parseArgs({
    // pnpm transmet le séparateur `--` au script : on l'ignore.
    args: process.argv.slice(2).filter((a) => a !== '--'),
    options: {
      matricule: { type: 'string' },
      nom: { type: 'string', default: 'Admin' },
      prenom: { type: 'string', default: 'Systeme' },
      telephone: { type: 'string' },
    },
  });
  const matricule =
    values.matricule ||
    (await demander("Matricule de l'admin (ex. ADMIN001) : "));
  if (!matricule || matricule.length > 15)
    throw new Error('Matricule requis (15 caractères max).');
  const motDePasse =
    process.env.ADMIN_PASSWORD ||
    (await demander('Mot de passe (12 caractères minimum conseillés) : '));
  const problemes = problemesMotDePasse(motDePasse, [matricule]);
  if (motDePasse.length < 10)
    problemes.push('Pour un compte admin, utilisez au moins 10 caractères.');
  if (problemes.length) throw new Error(problemes.join(' '));

  const app = await demarrerContexte();
  try {
    const prisma = app.get(PrismaService);
    const role = await prisma.role.upsert({
      where: { type: ROLES.ADMIN },
      update: {},
      create: { type: ROLES.ADMIN },
    });
    const existant = await prisma.utilisateur.findUnique({
      where: { matricule },
    });
    const commun = {
      password: await hacherMotDePasse(motDePasse),
      isMember: true,
      isActive: true,
      passwordChanged: true,
    };
    const admin = existant
      ? await prisma.utilisateur.update({
          where: { id: existant.id },
          data: commun,
        })
      : await prisma.utilisateur.create({
          data: {
            ...commun,
            matricule,
            nom: values.nom.slice(0, 15),
            prenom: values.prenom.slice(0, 15),
            telephone: values.telephone || null,
          },
        });
    await prisma.matriculeUtilise.createMany({
      data: [{ matricule }],
      skipDuplicates: true,
    });
    await prisma.utilisateurRole.createMany({
      data: [{ utilisateurId: admin.id, roleId: role.id }],
      skipDuplicates: true,
    });
    console.log(
      existant
        ? `✅ Admin ${matricule} mis à jour (mot de passe réinitialisé, rôle admin vérifié).`
        : `✅ Admin ${matricule} créé, avec toutes les permissions du rôle admin.`,
    );
  } finally {
    await app.close();
  }
}

main().catch(terminer);
