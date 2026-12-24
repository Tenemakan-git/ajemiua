-- Événements : entrée libre, ouverture des inscriptions (« Bientôt ») et intervenant
ALTER TABLE "evenements" ADD COLUMN "mode_inscription" VARCHAR(20) NOT NULL DEFAULT 'inscription';
ALTER TABLE "evenements" ADD COLUMN "ouverture_inscriptions" TIMESTAMP(3);
ALTER TABLE "evenements" ADD COLUMN "intervenant" VARCHAR(100);
