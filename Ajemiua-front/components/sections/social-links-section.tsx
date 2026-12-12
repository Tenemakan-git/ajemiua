import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Facebook, MessageCircle, Instagram, Youtube, Mail, Phone } from "lucide-react"
import Image from "next/image"

const socialLinks = [
  {
    name: "Facebook",
    icon: Facebook,
    url: "https://www.facebook.com/ajemiua.jamat.5",
    description: "Suivez nos actualités et événements",
    color: "bg-blue-600 hover:bg-blue-700",
    followers: "1.2K abonnés",
  },
  {
    name: "WhatsApp",
    icon: MessageCircle,
    url: "https://chat.whatsapp.com/DFp24FFOSVVEPOKCoVSlb7",
    description: "Rejoignez notre groupe communautaire",
    color: "bg-green-500 hover:bg-green-600",
    followers: "300+ membres",
  },
  // {
  //   name: "Instagram",
  //   icon: Instagram,
  //   url: "#",
  //   description: "Photos de nos activités et événements",
  //   color: "bg-pink-600 hover:bg-pink-700",
  //   followers: "800 abonnés",
  // }
]

const quickActions = [
  {
    title: "Adhésion Express",
    description: "Rejoignez l'AJEMIUA en 5 minutes",
    icon: Mail,
    action: "Adhérer maintenant",
    color: "bg-ajemiua-primary hover:bg-ajemiua-accent",
  },
  {
    title: "Urgence",
    description: "Besoin d'aide immédiate ?",
    icon: Phone,
    action: "Appeler maintenant",
    color: "bg-red-600 hover:bg-red-700",
  },
]

export function SocialLinksSection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Suivez-Nous</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Restez connectés avec notre communauté sur les réseaux sociaux et ne manquez aucune actualité.
          </p>
        </div>

        {/* Réseaux sociaux */}
        {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12"> */}
        <div className="flex sm:flex-wrap justify-start sm:justify-center items-stretch sm:items-center gap-4 sm:gap-6 mb-10 sm:mb-12 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto sm:overflow-visible snap-x snap-mandatory">
          {socialLinks.map((social, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 snap-start min-w-[240px] sm:min-w-0">
              <CardContent className="p-5 sm:p-6 text-center">
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full ${social.color} text-white mb-4`}
                >
                  <social.icon className="h-6 w-6 sm:h-8 sm:w-8" />
                </div>

                <h3 className="text-base sm:text-lg font-semibold text-ajemiua-primary mb-2">{social.name}</h3>

                <p className="text-ajemiua-muted-foreground text-sm mb-3 leading-relaxed">{social.description}</p>

                <div className="text-xs text-ajemiua-secondary font-medium mb-4">{social.followers}</div>

                <Button asChild size="sm" className={`w-full ${social.color} text-white`}>
                  <a href={social.url} target="_blank" rel="noopener noreferrer">
                    Suivre
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}

          <Card className="snap-start min-w-[240px] sm:min-w-0">
            <CardContent className="p-5 sm:p-6 text-center">
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-black rounded-full text-white mb-4`}
                >
                  <Image 
                    src={'images/tiktok-logo.avif'}
                    height={28}
                    width={28}
                    alt="logo tiktok"
                  />
                  {/* <social.icon className="h-8 w-8" /> */}
                </div>

                <h3 className="text-base sm:text-lg font-semibold text-ajemiua-primary mb-2">TikTok</h3>

                <p className="text-ajemiua-muted-foreground text-sm mb-3 leading-relaxed">Abonnez vous a notre compte TikTok</p>

                <div className="text-xs text-ajemiua-secondary font-medium mb-4">1200+ abonnés</div>

                <Button asChild size="sm" className={`w-full text-white`}>
                  <a href={`https://www.tiktok.com/@ajemiua?_t=ZM-908q5xajPbc&_r=1`} target="_blank" rel="noopener noreferrer">
                    Suivre
                  </a>
                </Button>
            </CardContent>
          </Card>
        </div>

        {/* Actions rapides */}
        {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quickActions.map((action, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300">
              <CardContent className="p-8">
                <div className="flex items-center space-x-4">
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 rounded-full ${action.color} text-white`}
                  >
                    <action.icon className="h-6 w-6" />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-ajemiua-primary mb-1">{action.title}</h3>
                    <p className="text-ajemiua-muted-foreground">{action.description}</p>
                  </div>

                  <Button className={action.color}>{action.action}</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div> */}

        {/* Newsletter */}
        <div className="mt-10 sm:mt-12 bg-ajemiua-muted rounded-2xl p-5 sm:p-8 text-center">
          <h3 className="text-xl sm:text-2xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Newsletter AJEMIUA</h3>
          <p className="text-ajemiua-muted-foreground mb-6 max-w-2xl mx-auto">
            Recevez nos actualités, rappels islamiques et informations sur les événements directement dans votre boîte
            mail.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Votre adresse email"
              className="flex-1 px-4 py-2 rounded-lg border border-ajemiua-primary/20 focus:outline-none focus:ring-2 focus:ring-ajemiua-primary"
            />
            <Button className="w-full sm:w-auto bg-ajemiua-primary hover:bg-ajemiua-accent">S'abonner</Button>
          </div>
        </div>
      </div>
    </section>
  )
}
