-- Paramètres de l'association, demandes d'adhésion, billets (QR) et présences aux événements,
-- journal d'activité du bureau, mise en ligne programmée, blocage après échecs de connexion.
-- Uniquement des ajouts : aucune donnée existante n'est modifiée.
-- AlterTable
ALTER TABLE "actualites" ADD COLUMN     "annonce_faite" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "programme_le" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "evenements" ADD COLUMN     "annonce_faite" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "programme_le" TIMESTAMP(3),
ADD COLUMN     "rappel_envoye" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "inscriptions_evenement" ADD COLUMN     "code" VARCHAR(16) NOT NULL DEFAULT upper(substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
ADD COLUMN     "pointe_le" TIMESTAMP(3),
ADD COLUMN     "pointe_par_id" INTEGER,
ADD COLUMN     "presence" VARCHAR(10);

-- AlterTable
ALTER TABLE "utilisateurs" ADD COLUMN     "bloque_jusqua" TIMESTAMP(3),
ADD COLUMN     "echecs_connexion" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "parametres" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nom_complet" VARCHAR(150) NOT NULL DEFAULT 'Association des Jeunes Étudiants Musulmans de l''IUA',
    "sigle" VARCHAR(20) NOT NULL DEFAULT 'AJEMIUA',
    "email_contact" VARCHAR(254),
    "telephone" VARCHAR(30),
    "adresse" VARCHAR(255),
    "facebook" VARCHAR(255),
    "whatsapp" VARCHAR(255),
    "adhesions_ouvertes" BOOLEAN NOT NULL DEFAULT true,
    "validation_demandes" BOOLEAN NOT NULL DEFAULT true,
    "changement_mot_de_passe" BOOLEAN NOT NULL DEFAULT true,
    "mot_de_passe_initial" VARCHAR(64),
    "prefixe_matricule" VARCHAR(10) NOT NULL DEFAULT 'filiere',
    "notif_evenement" BOOLEAN NOT NULL DEFAULT true,
    "notif_actualite" BOOLEAN NOT NULL DEFAULT true,
    "rappel_avant_evenement" BOOLEAN NOT NULL DEFAULT true,
    "rappel_du_jour" BOOLEAN NOT NULL DEFAULT false,
    "heure_rappel_du_jour" VARCHAR(5) NOT NULL DEFAULT '07:00',
    "dernier_rappel_du_jour" DATE,
    "annee_universitaire" VARCHAR(9),
    "rentree" DATE,
    "fin_annee" DATE,
    "duree_session_jours" INTEGER NOT NULL DEFAULT 30,
    "tentatives_max" INTEGER NOT NULL DEFAULT 5,
    "duree_blocage_minutes" INTEGER NOT NULL DEFAULT 15,
    "alerte_connexion" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parametres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demandes_adhesion" (
    "id" SERIAL NOT NULL,
    "nom" VARCHAR(15) NOT NULL,
    "prenom" VARCHAR(15) NOT NULL,
    "telephone" VARCHAR(15) NOT NULL,
    "email" VARCHAR(254),
    "filiere" VARCHAR(50) NOT NULL,
    "niveau" VARCHAR(20),
    "genre" VARCHAR(15) NOT NULL,
    "statut" VARCHAR(20) NOT NULL DEFAULT 'en_attente',
    "motif_refus" VARCHAR(255),
    "utilisateur_id" INTEGER,
    "traite_par_id" INTEGER,
    "traite_le" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demandes_adhesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_activite" (
    "id" SERIAL NOT NULL,
    "utilisateur_id" INTEGER,
    "action" VARCHAR(30) NOT NULL,
    "module" VARCHAR(30) NOT NULL,
    "cible_id" INTEGER,
    "libelle" VARCHAR(200),
    "methode" VARCHAR(10) NOT NULL,
    "chemin" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_activite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "demandes_adhesion_statut_idx" ON "demandes_adhesion"("statut");

-- CreateIndex
CREATE INDEX "journal_activite_created_at_idx" ON "journal_activite"("created_at");

-- CreateIndex
CREATE INDEX "journal_activite_module_idx" ON "journal_activite"("module");

-- CreateIndex
CREATE UNIQUE INDEX "inscriptions_evenement_code_key" ON "inscriptions_evenement"("code");

-- AddForeignKey
ALTER TABLE "inscriptions_evenement" ADD CONSTRAINT "inscriptions_evenement_pointe_par_id_fkey" FOREIGN KEY ("pointe_par_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandes_adhesion" ADD CONSTRAINT "demandes_adhesion_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demandes_adhesion" ADD CONSTRAINT "demandes_adhesion_traite_par_id_fkey" FOREIGN KEY ("traite_par_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_activite" ADD CONSTRAINT "journal_activite_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Ligne unique des paramètres
INSERT INTO "parametres" ("id") VALUES (1) ON CONFLICT DO NOTHING;
ALTER TABLE "parametres" ADD CONSTRAINT "parametres_ligne_unique" CHECK ("id" = 1);
ALTER TABLE "inscriptions_evenement" ADD CONSTRAINT "inscriptions_evenement_presence_valeur" CHECK ("presence" IS NULL OR "presence" IN ('present', 'absent'));
ALTER TABLE "demandes_adhesion" ADD CONSTRAINT "demandes_adhesion_statut_valeur" CHECK ("statut" IN ('en_attente', 'validee', 'refusee'));
