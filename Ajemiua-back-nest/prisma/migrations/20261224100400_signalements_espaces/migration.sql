-- Espaces de prière signalés depuis le site, à vérifier par le bureau
CREATE TABLE "signalements_espaces" (
    "id" SERIAL NOT NULL,
    "nom" VARCHAR(150) NOT NULL,
    "campus" VARCHAR(150),
    "lieu" VARCHAR(255) NOT NULL,
    "details" TEXT,
    "contact" VARCHAR(120),
    "statut" VARCHAR(20) NOT NULL DEFAULT 'nouveau',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "signalements_espaces_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "signalements_espaces_statut_idx" ON "signalements_espaces"("statut");
