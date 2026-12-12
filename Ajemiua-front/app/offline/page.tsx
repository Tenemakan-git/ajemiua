export default function OfflinePage() {
  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="text-2xl font-semibold">Vous êtes hors ligne</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Vérifiez votre connexion Internet, puis réessayez.
        </p>
        <a
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Retour à l’accueil
        </a>
      </div>
    </main>
  )
}
