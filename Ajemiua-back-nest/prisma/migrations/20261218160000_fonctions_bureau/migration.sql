-- Fonctions du bureau : brouillons d'actualités, places et ouverture des inscriptions aux événements,
-- e-mail et photo des membres, iqama / Jumu'a / adhan par prière.
-- AlterTable
ALTER TABLE "actualites" ADD COLUMN     "statut" VARCHAR(20) NOT NULL DEFAULT 'publie';

-- AlterTable
ALTER TABLE "evenements" ADD COLUMN     "inscriptions_ouvertes" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "places" INTEGER;

-- AlterTable
ALTER TABLE "horaires_priere" ADD COLUMN     "adhan_prieres" TEXT[] DEFAULT ARRAY['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']::TEXT[],
ADD COLUMN     "asr_iqama" VARCHAR(5),
ADD COLUMN     "dhuhr_iqama" VARCHAR(5),
ADD COLUMN     "fajr_iqama" VARCHAR(5),
ADD COLUMN     "isha_iqama" VARCHAR(5),
ADD COLUMN     "jumua" VARCHAR(5),
ADD COLUMN     "maghrib_iqama" VARCHAR(5);

-- AlterTable
ALTER TABLE "utilisateurs" ADD COLUMN     "email" VARCHAR(254),
ADD COLUMN     "photo" VARCHAR(255);

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_email_key" ON "utilisateurs"("email");


-- Nombre de places strictement positif (null = sans limite)
ALTER TABLE "evenements" ADD CONSTRAINT "evenements_places_positive" CHECK ("places" IS NULL OR "places" > 0);
