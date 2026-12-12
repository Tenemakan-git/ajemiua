"use client"

import type React from "react"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Sidebar } from "./sidebar"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const permissions = usePermissions()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/authentification/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return
    if (!user) return
    if (user.password_changed === false) {
      router.push("/authentification/change-password")
    }
  }, [isAuthenticated, isLoading, router, user])

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return
    if (!user) return
    if (user.is_admin) return
    if (permissions.isLoading) return

    if (permissions.codes.length === 0) {
      router.push("/profil")
    }
  }, [isAuthenticated, isLoading, permissions.codes.length, permissions.isLoading, router, user])

  if (isLoading || (isAuthenticated && user && !user.is_admin && permissions.isLoading)) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ajemiua-primary"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  if (user?.password_changed === false) {
    return null
  }

  if (user && !user.is_admin && !permissions.isLoading && permissions.codes.length === 0) {
    return null
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
        <main className="flex-1 overflow-y-auto bg-gray-50">{children}</main>
      </div>
    </div>
  )
}
