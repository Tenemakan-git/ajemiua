-- Horaires de prière : méthode de calcul des heures proposées au bureau
ALTER TABLE "horaires_priere" ADD COLUMN "methode_calcul" VARCHAR(20) NOT NULL DEFAULT 'mwl';
