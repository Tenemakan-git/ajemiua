import Link from "next/link"
import { CONTENEUR, LienBouton, NoteExemple, Surtitre, Titre } from "@/components/site/elements"
import { CATEGORIES, nomCategorie } from "@/lib/ressources"
import { cn } from "@/lib/utils"
import type { RessourceIslamique } from "@/types"

export function Bibliotheque({ donnees, exemple }: { donnees: RessourceIslamique[]; exemple: boolean }) {
  return (
    <section className="bg-brume">
      <div className={cn(CONTENEUR, "flex flex-col gap-6 py-20 sm:py-[110px]")}>
        <Surtitre>Bibliothèque</Surtitre>
        <Titre>Ressources islamiques pour étudier à votre rythme.</Titre>
        <p className="max-w-[34em] text-base leading-[1.7] text-texte">
          Des livres et des supports de cours en PDF, classés par thème, à télécharger gratuitement.
        </p>
        <div className="flex flex-wrap gap-2.5">
          {Object.entries(CATEGORIES)
            .filter(([cle]) => cle !== "general")
            .map(([cle, { nom, arabe }]) => (
              <Link
                key={cle}
                href={`/resources?categorie=${cle}`}
                className="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-bordure bg-white px-5 font-semibold transition-colors hover:border-vert"
              >
                <span lang="ar" className="font-arabic text-lg text-vert">
                  {arabe}
                </span>
                {nom}
              </Link>
            ))}
          <LienBouton href="/resources" className="min-h-12 px-5 font-semibold">
            Toute la bibliothèque
          </LienBouton>
        </div>
        {donnees.length > 0 && (
          <div className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-3.5">
            {donnees.slice(0, 3).map((r) => (
              <Link
                key={r.id}
                href={`/resources?categorie=${r.categorie ?? "general"}`}
                className="group flex flex-col gap-2.5 rounded-[18px] bg-white p-5"
              >
                <span className="self-start rounded-full bg-bleu-pale px-2.5 py-1 text-[11px] font-bold tracking-[.08em] text-surtitre">
                  PDF
                </span>
                <span className="font-semibold leading-[1.4] transition-colors group-hover:text-[#0A6FA3]">{r.titre}</span>
                <span className="text-[13px] text-gris">{nomCategorie(r.categorie)}</span>
              </Link>
            ))}
          </div>
        )}
        <NoteExemple visible={exemple} />
      </div>
    </section>
  )
}
