-- Galerie : catégorie, album, date de prise de vue, durée des vidéos et mise à la une
ALTER TABLE "galerie_medias" ADD COLUMN "categorie" VARCHAR(40);
ALTER TABLE "galerie_medias" ADD COLUMN "album" VARCHAR(120);
ALTER TABLE "galerie_medias" ADD COLUMN "date_prise" DATE;
ALTER TABLE "galerie_medias" ADD COLUMN "duree" INTEGER;
ALTER TABLE "galerie_medias" ADD COLUMN "a_la_une" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "galerie_medias_album_idx" ON "galerie_medias"("album");
