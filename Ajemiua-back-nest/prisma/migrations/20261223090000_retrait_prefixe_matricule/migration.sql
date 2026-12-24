-- Le matricule ne dépend plus de la filière : toujours AJM-IUA-<année>-<rang> (ex. AJM-IUA-26-0315).
-- Le réglage « Préfixe du matricule » disparaît.
ALTER TABLE "parametres" DROP COLUMN "prefixe_matricule";
