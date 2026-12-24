-- Actualités : date du dernier envoi de la notification (nouvel envoi possible)
ALTER TABLE "actualites" ADD COLUMN "notifiee_le" TIMESTAMP(3);
