-- Migration initiale : schéma AJEMIUA aux conventions Nest/Prisma (tables au pluriel, snake_case, ids Int).
-- Appliquée par `pnpm run db:deploy`.

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" SERIAL NOT NULL,
    "matricule" VARCHAR(15),
    "telephone" VARCHAR(15),
    "nom" VARCHAR(15) NOT NULL,
    "prenom" VARCHAR(15) NOT NULL,
    "filiere" VARCHAR(50),
    "genre" VARCHAR(15),
    "password" VARCHAR(255) NOT NULL,
    "password_changed" BOOLEAN NOT NULL DEFAULT false,
    "is_member" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "derniere_connexion" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "utilisateur_roles" (
    "id" SERIAL NOT NULL,
    "utilisateur_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "utilisateur_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appareils_push" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appareils_push_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matricules_utilises" (
    "id" SERIAL NOT NULL,
    "matricule" VARCHAR(15) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matricules_utilises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jetons_rafraichissement" (
    "id" SERIAL NOT NULL,
    "jti" VARCHAR(64) NOT NULL,
    "utilisateur_id" INTEGER,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jetons_rafraichissement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "auteur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(120) NOT NULL,
    "label" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actualites" (
    "id" SERIAL NOT NULL,
    "titre" VARCHAR(30) NOT NULL,
    "contenu" TEXT NOT NULL,
    "media" VARCHAR(255) NOT NULL DEFAULT '',
    "date" DATE NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "duree" VARCHAR(20) NOT NULL DEFAULT 'jamais',
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "type_resource" VARCHAR(10),
    "lien_resource" VARCHAR(200),
    "fichier_resource" VARCHAR(255),
    "utilisateur_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actualites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actualite_pdfs" (
    "id" SERIAL NOT NULL,
    "fichier" VARCHAR(255) NOT NULL,
    "actualite_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actualite_pdfs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archives" (
    "id" SERIAL NOT NULL,
    "titre" VARCHAR(30) NOT NULL,
    "contenu" TEXT NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "archives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evenements" (
    "id" SERIAL NOT NULL,
    "titre" VARCHAR(30) NOT NULL,
    "description" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "date_debut" TIMESTAMP(3),
    "date_fin" TIMESTAMP(3),
    "timezone" VARCHAR(50),
    "media" VARCHAR(255),
    "type" VARCHAR(20) NOT NULL,
    "type_resource" VARCHAR(10),
    "lien_resource" VARCHAR(200),
    "fichier_resource" VARCHAR(255),
    "statut" VARCHAR(20) NOT NULL DEFAULT 'active',
    "visibilite" VARCHAR(20) NOT NULL DEFAULT 'public',
    "published_at" TIMESTAMP(3),
    "lieu_nom" VARCHAR(100),
    "lieu_adresse" VARCHAR(255),
    "lieu_lat" DECIMAL(9,6),
    "lieu_lng" DECIMAL(9,6),
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evenements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evenement_pdfs" (
    "id" SERIAL NOT NULL,
    "fichier" VARCHAR(255) NOT NULL,
    "evenement_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evenement_pdfs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inscriptions_evenement" (
    "id" SERIAL NOT NULL,
    "nom_complet" VARCHAR(120),
    "email" VARCHAR(254),
    "telephone" VARCHAR(30),
    "statut" VARCHAR(20) NOT NULL DEFAULT 'confirmee',
    "evenement_id" INTEGER NOT NULL,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inscriptions_evenement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "galerie_medias" (
    "id" SERIAL NOT NULL,
    "titre" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "type" VARCHAR(10) NOT NULL,
    "image" VARCHAR(255),
    "video" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "galerie_medias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rappels_islamiques" (
    "id" SERIAL NOT NULL,
    "contenu_arabe" TEXT,
    "traduction" TEXT,
    "type" VARCHAR(30) NOT NULL,
    "rapporter_par" VARCHAR(50),
    "source" VARCHAR(100),
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rappels_islamiques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ressources_islamiques" (
    "id" SERIAL NOT NULL,
    "titre" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "contenu" TEXT NOT NULL DEFAULT '',
    "type" VARCHAR(20) NOT NULL,
    "categorie" VARCHAR(20) NOT NULL DEFAULT 'general',
    "url" VARCHAR(200),
    "image_couverture" VARCHAR(255),
    "auteur_nom" VARCHAR(120),
    "date_publication" TIMESTAMP(3),
    "duree_secondes" INTEGER,
    "statut" VARCHAR(20) NOT NULL DEFAULT 'publie',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ressources_islamiques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ressource_fichiers" (
    "id" SERIAL NOT NULL,
    "fichier" VARCHAR(255) NOT NULL,
    "label" VARCHAR(120),
    "mime_type" VARCHAR(120),
    "ressource_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ressource_fichiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "horaires_priere" (
    "id" SERIAL NOT NULL,
    "city" VARCHAR(120) NOT NULL DEFAULT 'Abidjan',
    "country" VARCHAR(120) NOT NULL DEFAULT 'Côte d''Ivoire',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Abidjan',
    "effective_date" DATE NOT NULL,
    "fajr" VARCHAR(5) NOT NULL,
    "dhuhr" VARCHAR(5) NOT NULL,
    "asr" VARCHAR(5) NOT NULL,
    "maghrib" VARCHAR(5) NOT NULL,
    "isha" VARCHAR(5) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "horaires_priere_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "espaces_priere" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "campus" VARCHAR(150) NOT NULL,
    "location" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "capacity" INTEGER,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "map_url" VARCHAR(500) NOT NULL DEFAULT '',
    "facilities" JSONB NOT NULL DEFAULT '[]',
    "images" JSONB NOT NULL DEFAULT '[]',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "utilisateur_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "espaces_priere_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_matricule_key" ON "utilisateurs"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_telephone_key" ON "utilisateurs"("telephone");

-- CreateIndex
CREATE INDEX "utilisateur_roles_role_id_idx" ON "utilisateur_roles"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateur_roles_utilisateur_id_role_id_key" ON "utilisateur_roles"("utilisateur_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "appareils_push_token_key" ON "appareils_push"("token");

-- CreateIndex
CREATE INDEX "appareils_push_utilisateur_id_idx" ON "appareils_push"("utilisateur_id");

-- CreateIndex
CREATE UNIQUE INDEX "matricules_utilises_matricule_key" ON "matricules_utilises"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "jetons_rafraichissement_jti_key" ON "jetons_rafraichissement"("jti");

-- CreateIndex
CREATE INDEX "jetons_rafraichissement_utilisateur_id_idx" ON "jetons_rafraichissement"("utilisateur_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_type_key" ON "roles"("type");

-- CreateIndex
CREATE INDEX "roles_auteur_id_idx" ON "roles"("auteur_id");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE INDEX "actualites_utilisateur_id_idx" ON "actualites"("utilisateur_id");

-- CreateIndex
CREATE INDEX "actualite_pdfs_actualite_id_idx" ON "actualite_pdfs"("actualite_id");

-- CreateIndex
CREATE INDEX "archives_utilisateur_id_idx" ON "archives"("utilisateur_id");

-- CreateIndex
CREATE INDEX "evenements_utilisateur_id_idx" ON "evenements"("utilisateur_id");

-- CreateIndex
CREATE INDEX "evenements_date_idx" ON "evenements"("date");

-- CreateIndex
CREATE INDEX "evenement_pdfs_evenement_id_idx" ON "evenement_pdfs"("evenement_id");

-- CreateIndex
CREATE INDEX "inscriptions_evenement_evenement_id_idx" ON "inscriptions_evenement"("evenement_id");

-- CreateIndex
CREATE INDEX "inscriptions_evenement_utilisateur_id_idx" ON "inscriptions_evenement"("utilisateur_id");

-- CreateIndex
CREATE INDEX "galerie_medias_utilisateur_id_idx" ON "galerie_medias"("utilisateur_id");

-- CreateIndex
CREATE INDEX "rappels_islamiques_utilisateur_id_idx" ON "rappels_islamiques"("utilisateur_id");

-- CreateIndex
CREATE INDEX "ressources_islamiques_utilisateur_id_idx" ON "ressources_islamiques"("utilisateur_id");

-- CreateIndex
CREATE INDEX "ressource_fichiers_ressource_id_idx" ON "ressource_fichiers"("ressource_id");

-- CreateIndex
CREATE INDEX "espaces_priere_utilisateur_id_idx" ON "espaces_priere"("utilisateur_id");

-- AddForeignKey
ALTER TABLE "utilisateur_roles" ADD CONSTRAINT "utilisateur_roles_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateur_roles" ADD CONSTRAINT "utilisateur_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appareils_push" ADD CONSTRAINT "appareils_push_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jetons_rafraichissement" ADD CONSTRAINT "jetons_rafraichissement_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_auteur_id_fkey" FOREIGN KEY ("auteur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualites" ADD CONSTRAINT "actualites_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite_pdfs" ADD CONSTRAINT "actualite_pdfs_actualite_id_fkey" FOREIGN KEY ("actualite_id") REFERENCES "actualites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archives" ADD CONSTRAINT "archives_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenements" ADD CONSTRAINT "evenements_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement_pdfs" ADD CONSTRAINT "evenement_pdfs_evenement_id_fkey" FOREIGN KEY ("evenement_id") REFERENCES "evenements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscriptions_evenement" ADD CONSTRAINT "inscriptions_evenement_evenement_id_fkey" FOREIGN KEY ("evenement_id") REFERENCES "evenements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscriptions_evenement" ADD CONSTRAINT "inscriptions_evenement_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "galerie_medias" ADD CONSTRAINT "galerie_medias_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rappels_islamiques" ADD CONSTRAINT "rappels_islamiques_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ressources_islamiques" ADD CONSTRAINT "ressources_islamiques_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ressource_fichiers" ADD CONSTRAINT "ressource_fichiers_ressource_id_fkey" FOREIGN KEY ("ressource_id") REFERENCES "ressources_islamiques"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "espaces_priere" ADD CONSTRAINT "espaces_priere_utilisateur_id_fkey" FOREIGN KEY ("utilisateur_id") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Contraintes que Prisma ne sait pas décrire dans schema.prisma
-- Un membre ne s'inscrit qu'une fois à un événement ; un e-mail invité non plus (casse ignorée).
CREATE UNIQUE INDEX "inscriptions_evenement_membre_unique"
  ON "inscriptions_evenement" ("evenement_id", "utilisateur_id")
  WHERE "utilisateur_id" IS NOT NULL;
CREATE UNIQUE INDEX "inscriptions_evenement_email_unique"
  ON "inscriptions_evenement" ("evenement_id", lower("email"))
  WHERE "utilisateur_id" IS NULL AND "email" IS NOT NULL;

ALTER TABLE "espaces_priere" ADD CONSTRAINT "espaces_priere_capacity_positive" CHECK ("capacity" IS NULL OR "capacity" >= 0);
