-- Rappels : titre, jour d'affichage et heure de la notification
ALTER TABLE "rappels_islamiques" ADD COLUMN "titre" VARCHAR(80);
ALTER TABLE "rappels_islamiques" ADD COLUMN "date_prevue" DATE;
ALTER TABLE "rappels_islamiques" ADD COLUMN "heure_notification" VARCHAR(5);
CREATE INDEX "rappels_islamiques_date_prevue_idx" ON "rappels_islamiques"("date_prevue");
