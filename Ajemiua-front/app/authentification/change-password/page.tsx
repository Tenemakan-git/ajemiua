"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { AuthService } from "@/lib/api/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export default function ChangePasswordPage() {
  const { user, refreshUser, logout } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const canSubmit = useMemo(() => {
    if (!oldPassword.trim()) return false
    if (!newPassword.trim()) return false
    if (newPassword !== confirmPassword) return false
    return true
  }, [confirmPassword, newPassword, oldPassword])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!canSubmit) return

    try {
      setIsSubmitting(true)
      await AuthService.changePassword({ old_password: oldPassword, new_password: newPassword })
      await refreshUser()

      toast({
        title: "Mot de passe modifié",
        description: "Votre mot de passe a été changé avec succès.",
      })

      const isAdmin = Boolean(user?.is_admin)
      router.push(isAdmin ? "/dashboard" : "/profil")
    } catch (err: any) {
      toast({
        title: "Changement échoué",
        description: err?.message || "Erreur lors du changement de mot de passe",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent p-4">
      <div className="relative w-full max-w-md">
        <Card className="shadow-2xl border-0">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-2xl font-bold text-ajemiua-primary">Changer le mot de passe</CardTitle>
            <CardDescription>
              {user?.password_changed === false
                ? "Première connexion : vous devez définir un nouveau mot de passe."
                : "Définissez un nouveau mot de passe."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="old_password">Ancien mot de passe</Label>
                <Input
                  id="old_password"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new_password">Nouveau mot de passe</Label>
                <Input
                  id="new_password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm_password">Confirmer</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
                {confirmPassword && newPassword !== confirmPassword ? (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2">
                    Les mots de passe ne correspondent pas.
                  </div>
                ) : null}
              </div>

              <Button
                type="submit"
                className="w-full bg-ajemiua-primary hover:bg-ajemiua-accent"
                disabled={isSubmitting || !canSubmit}
              >
                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t pt-6">
            <Button
              type="button"
              variant="destructive"
              className="w-full"
              onClick={() => logout()}
              disabled={isSubmitting}
            >
              Déconnexion
            </Button>
            <div className="text-center text-xs text-muted-foreground">
              <Link href="/authentification/login" className="underline">
                Retour à la connexion
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
