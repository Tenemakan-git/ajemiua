"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { LogIn, User, Lock, ArrowLeft } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"

export default function LoginPage() {
  const [matricule, setMatricule] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const { login } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)
    
    try {
      await login({ matricule, password })
      toast({
        title: "Connexion réussie",
        description: "Bienvenue sur AJEMIUA !",
      })
    } catch (err: any) {
      setError(err.message || "Erreur lors de la connexion")
      toast({
        title: "Erreur de connexion",
        description: err.message || "Identifiants incorrects",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* Decorative Elements */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-ajemiua-secondary/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-10 right-10 w-40 h-40 bg-ajemiua-primary/20 rounded-full blur-3xl"></div>

      {/* Login Card */}
      <div className="relative w-full max-w-md">
        {/* Back Button */}
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-white hover:text-ajemiua-secondary transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm font-medium">Retour à l'accueil</span>
        </Link>

        <Card className="shadow-2xl border-0">
          <CardHeader className="space-y-4 text-center pb-8">
            {/* Logo */}
            <div className="flex justify-center mb-4">
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-ajemiua-primary shadow-lg">
                <Image
                  src="/images/AJEMIUA-logo.jpeg"
                  alt="Logo AJEMIUA"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold text-ajemiua-primary">
                Connexion
              </CardTitle>
              <CardDescription className="text-base">
                Accédez à votre espace membre AJEMIUA
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Error Message */}
              {error && (
                <div className="p-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                  {error}
                </div>
              )}

              {/* Matricule Field */}
              <div className="space-y-2">
                <Label htmlFor="matricule" className="text-foreground">
                  <User className="h-4 w-4 inline mr-2" />
                  Matricule
                </Label>
                <Input
                  id="matricule"
                  type="text"
                  placeholder="Votre matricule"
                  value={matricule}
                  onChange={(e) => setMatricule(e.target.value)}
                  required
                  className="h-11 focus-visible:ring-ajemiua-primary/50"
                  disabled={isLoading}
                />
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-foreground">
                  <Lock className="h-4 w-4 inline mr-2" />
                  Mot de passe
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Votre mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 focus-visible:ring-ajemiua-primary/50"
                  disabled={isLoading}
                />
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-11 bg-ajemiua-primary hover:bg-ajemiua-accent text-white font-semibold shadow-lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin">⏳</span>
                    Connexion en cours...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <LogIn className="h-5 w-5" />
                    Se connecter
                  </span>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4 border-t pt-6">
            {/* Additional Info */}
            <div className="text-center text-xs text-muted-foreground">
              <p>Association des Jeunes Étudiants Musulmans</p>
              <p className="text-ajemiua-secondary font-medium">Institut Universitaire d'Abidjan</p>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
