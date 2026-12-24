-- Carte de membre : niveau d'études du membre et nom du président (signature).
-- Uniquement des ajouts : aucune donnée existante n'est modifiée.
ALTER TABLE "utilisateurs" ADD COLUMN "niveau" VARCHAR(20);
ALTER TABLE "parametres" ADD COLUMN "nom_president" VARCHAR(60);
