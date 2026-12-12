"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Users, FileText, Calendar, BookOpen, Bell, Settings, LogOut, Menu, X, Home, HomeIcon, LucideHome, LucideCircleGauge, ChevronDown, Image, Clock, MapPin, User } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"

const dashboardMenuItems = [
  {
    id: "overview",
    label: "Aperçu",
    href: "/dashboard",
    icon: "LucideCircleGauge",
  },
  {
    id: "members",
    label: "Membres",
    href: "/dashboard/members",
    icon: "Users",
  },
  {
    id: "news",
    label: "Actualités",
    href: "/dashboard/news",
    icon: "FileText",
  },
  {
    id: "events",
    label: "Événements",
    href: "/dashboard/events",
    icon: "Calendar",
  },
  {
    id: "galerie",
    label: "Galerie",
    href: "/dashboard/galerie",
    icon: "Image",
  },
  {
    id: "resources",
    label: "Bibliothèque",
    href: "/dashboard/resources",
    icon: "BookOpen",
  },
  {
    id: "prayer-times",
    label: "Horaires Prières",
    href: "/dashboard/prayer-times",
    icon: "Clock",
  },
  {
    id: "prayer-spaces",
    label: "Espaces Prière",
    href: "/dashboard/prayer-spaces",
    icon: "MapPin",
  },
  {
    id: "reminders",
    label: "Rappels",
    href: "/dashboard/reminders",
    icon: "Bell",
  },
  {
    id: "settings",
    label: "Paramètres",
    href: "/dashboard/settings",
    icon: "Settings",
  },
]

const MENU_PERMISSIONS: Record<string, string[]> = {
  members: ["members:read"],
  news: ["news:read"],
  events: ["events:read"],
  galerie: ["galerie:read"],
  resources: ["resources:read"],
  reminders: ["reminders:read"],
  "prayer-times": ["prayer_times:read"],
  "prayer-spaces": ["prayer_spaces:read"],
  settings: ["roles:read", "permissions:read"],
}

const SETTINGS_LINKS = [
  { id: "roles", label: "Gestion de rôle", href: "/dashboard/roles", permissions: ["roles:read"] },
  { id: "permissions", label: "Permissions", href: "/dashboard/permissions", permissions: ["permissions:read"] },
]

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Users,
  FileText,
  Calendar,
  Image,
  BookOpen,
  Clock,
  MapPin,
  Bell,
  Settings,
  LogOut,
  LucideCircleGauge
}

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const permissions = usePermissions()
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  useEffect(() => {
    if (pathname === "/dashboard/settings" || pathname.startsWith("/dashboard/roles") || pathname.startsWith("/dashboard/permissions")) {
      setIsSettingsOpen(true)
    }
  }, [pathname])

  const handleLogout = async () => {
    await logout()
  }

  const userInitials = user
    ? `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase()
    : "U"

  const canSeeByPermissions = (required: string[] | undefined) => {
    if (!required || required.length === 0) return true
    if (!user) return false
    if (user.is_admin) return true
    if (permissions.isLoading) return false
    return required.some((code) => permissions.can(code))
  }

  const visibleSettingsLinks = SETTINGS_LINKS.filter((l) => canSeeByPermissions(l.permissions))

  const visibleMenuItems = dashboardMenuItems.filter((item) => {
    if (item.id === "overview") {
      if (!user) return false
      if (user.is_admin) return true
      if (permissions.isLoading) return false
      return permissions.codes.length > 0
    }

    const required = MENU_PERMISSIONS[item.id]
    if (!required) return true
    if (item.id === "settings") return visibleSettingsLinks.length > 0
    return canSeeByPermissions(required)
  })

  const sidebarContent = (
    <>
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-ajemiua-accent">
        <h2 className="text-xl font-bold">AJEMIUA</h2>
        <p className="text-sm text-white/80">Espace Membre</p>
      </div>
      <div className="p-4 border-b border-ajemiua-accent">
        <Link
          href="/"
          onClick={() => setIsMobileOpen(false)}
          className="w-full inline-flex items-center gap-3 px-4 py-2 rounded-lg text-ajemiua-primary-foreground hover:bg-ajemiua-accent transition-colors text-sm font-medium"
        >
          <Home className="w-5 h-5" />
          <span>Accueil</span>
        </Link>
      </div>

      {/* User Info */}
      {user && (
        <div className="p-4 border-b border-ajemiua-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-ajemiua-secondary flex items-center justify-center text-sm font-bold">
              {userInitials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">
                {user.prenom} {user.nom}
              </p>
              <p className="text-xs text-white/70 truncate">{user.matricule}</p>
            </div>
            <Link
              href="/dashboard/profile"
              onClick={() => setIsMobileOpen(false)}
              className="p-2 rounded-md text-ajemiua-primary-foreground hover:bg-ajemiua-accent transition-colors"
              aria-label="Profil"
              title="Profil"
            >
              <User className="w-5 h-5" />
            </Link>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {visibleMenuItems.map((item) => {
            const IconComponent = iconMap[item.icon]
            const isActive = pathname === item.href

            if (item.id === "settings") {
              const isAnySettingsActive =
                pathname === "/dashboard/settings" || pathname.startsWith("/dashboard/roles") || pathname.startsWith("/dashboard/permissions")

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen((v) => !v)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isAnySettingsActive
                        ? "bg-white/90 text-ajemiua-primary"
                        : "text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {IconComponent && <IconComponent className="w-5 h-5 flex-shrink-0" />}
                      <span className="text-sm font-medium">{item.label}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isSettingsOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {isSettingsOpen && visibleSettingsLinks.length > 0 && (
                    <ul className="mt-1 ml-4 space-y-1">
                      {visibleSettingsLinks.map((link) => (
                        <li key={link.id}>
                          <Link
                            href={link.href}
                            onClick={() => setIsMobileOpen(false)}
                            className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
                              pathname === link.href || pathname.startsWith(link.href)
                                ? "bg-white/90 text-ajemiua-primary"
                                : "text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
                            }`}
                          >
                            <span className="text-sm font-medium">{link.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            }

            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? "bg-white/90 text-ajemiua-primary"
                      : "text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
                  }`}
                >
                  {IconComponent && <IconComponent className="w-5 h-5 flex-shrink-0" />}
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-ajemiua-accent">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-ajemiua-primary-foreground hover:bg-ajemiua-accent transition-colors text-sm font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Déconnexion</span>
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-ajemiua-primary text-white rounded-lg shadow-lg"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-ajemiua-primary text-ajemiua-primary-foreground 
          flex flex-col h-full
          transform transition-transform duration-300 ease-in-out
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
