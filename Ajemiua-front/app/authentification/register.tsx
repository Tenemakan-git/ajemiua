"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { UserPlus, User, Lock, Phone, ArrowLeft, GraduationCap } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    telephone: "",
    matricule: "",
    password: "",
    confirmPassword: ""
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { register } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.prenom.trim()) newErrors.prenom = "Le prénom est requis"
    if (!formData.nom.trim()) newErrors.nom = "Le nom est requis"
    if (!formData.telephone.trim()) newErrors.telephone = "Le téléphone est requis"
    if (!formData.matricule.trim()) newErrors.matricule = "Le matricule est requis"
    if (!formData.password) {
      newErrors.password = "Le mot de passe est requis"
    } else if (formData.password.length < 6) {
      newErrors.password = "Le mot de passe doit contenir au moins 6 caractères"
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsLoading(true)
    
    try {
      const response = await register({
        matricule: formData.matricule,
        nom: formData.nom,
        prenom: formData.prenom,
        telephone: formData.telephone,
        password: formData.password,
      })
      toast({
        title: "Inscription réussie",
        description: response.message || "Votre inscription a été reçue. Un administrateur doit valider votre compte.",
      })
      // Rediriger vers la page de connexion après 3 secondes
      setTimeout(() => {
        router.push("/authentification/login")
      }, 3000)
    } catch (err: any) {
      const errorMessage = err.message || "Erreur lors de l'inscription"
      toast({
        title: "Erreur d'inscription",
        description: errorMessage,
        variant: "destructive",
      })
      // Afficher l'erreur dans le formulaire
      if (errorMessage.includes("matricule")) {
        setErrors({ matricule: "Ce matricule est déjà utilisé" })
      } else if (errorMessage.includes("téléphone") || errorMessage.includes("telephone")) {
        setErrors({ telephone: "Ce numéro de téléphone est déjà utilisé" })
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent p-4 py-12">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* Decorative Elements */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-ajemiua-secondary/20 rounded-full blur-3xl"></div>
      <div className="absolute bottom-10 right-10 w-40 h-40 bg-ajemiua-primary/20 rounded-full blur-3xl"></div>

      {/* Register Card */}
      <div className="relative w-full max-w-2xl">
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
                Inscription
              </CardTitle>
              <CardDescription className="text-base">
                Rejoignez la communauté AJEMIUA
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prenom" className="text-foreground">
                    <User className="h-4 w-4 inline mr-2" />
                    Prénom
                  </Label>
                  <Input
                    id="prenom"
                    type="text"
                    placeholder="Votre prénom"
                    value={formData.prenom}
                    onChange={(e) => handleChange("prenom", e.target.value)}
                    className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.prenom ? "border-amber-500" : ""}`}
                    disabled={isLoading}
                  />
                  {errors.prenom && <p className="text-xs text-amber-600">{errors.prenom}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nom" className="text-foreground">
                    <User className="h-4 w-4 inline mr-2" />
                    Nom
                  </Label>
                  <Input
                    id="nom"
                    type="text"
                    placeholder="Votre nom"
                    value={formData.nom}
                    onChange={(e) => handleChange("nom", e.target.value)}
                    className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.nom ? "border-amber-500" : ""}`}
                    disabled={isLoading}
                  />
                  {errors.nom && <p className="text-xs text-amber-600">{errors.nom}</p>}
                </div>
              </div>

              {/* Phone Field */}
              <div className="space-y-2">
                <Label htmlFor="telephone" className="text-foreground">
                  <Phone className="h-4 w-4 inline mr-2" />
                  Téléphone
                </Label>
                <Input
                  id="telephone"
                  type="tel"
                  placeholder="+225 XX XX XX XX XX"
                  value={formData.telephone}
                  onChange={(e) => handleChange("telephone", e.target.value)}
                  className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.telephone ? "border-amber-500" : ""}`}
                  disabled={isLoading}
                />
                {errors.telephone && <p className="text-xs text-amber-600">{errors.telephone}</p>}
              </div>

              {/* Matricule Field */}
              <div className="space-y-2">
                <Label htmlFor="matricule" className="text-foreground">
                  <GraduationCap className="h-4 w-4 inline mr-2" />
                  Matricule
                </Label>
                <Input
                  id="matricule"
                  type="text"
                  placeholder="Votre matricule"
                  value={formData.matricule}
                  onChange={(e) => handleChange("matricule", e.target.value)}
                  className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.matricule ? "border-amber-500" : ""}`}
                  disabled={isLoading}
                />
                {errors.matricule && <p className="text-xs text-amber-600">{errors.matricule}</p>}
              </div>

              {/* Password Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-foreground">
                    <Lock className="h-4 w-4 inline mr-2" />
                    Mot de passe
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Minimum 6 caractères"
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.password ? "border-amber-500" : ""}`}
                    disabled={isLoading}
                  />
                  {errors.password && <p className="text-xs text-amber-600">{errors.password}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-foreground">
                    <Lock className="h-4 w-4 inline mr-2" />
                    Confirmer le mot de passe
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirmez votre mot de passe"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange("confirmPassword", e.target.value)}
                    className={`h-11 focus-visible:ring-ajemiua-primary/50 ${errors.confirmPassword ? "border-amber-500" : ""}`}
                    disabled={isLoading}
                  />
                  {errors.confirmPassword && <p className="text-xs text-amber-600">{errors.confirmPassword}</p>}
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-11 bg-ajemiua-primary hover:bg-ajemiua-accent text-white font-semibold shadow-lg mt-6"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin">⏳</span>
                    Inscription en cours...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    S'inscrire
                  </span>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4 border-t pt-6">
            <div className="text-center text-sm text-muted-foreground">
              Vous avez déjà un compte ?{" "}
              <Link 
                href="/authentification/login" 
                className="text-ajemiua-primary hover:text-ajemiua-accent font-semibold transition-colors"
              >
                Se connecter
              </Link>
            </div>
            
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
