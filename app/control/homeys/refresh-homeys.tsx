"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function RefreshHomeys() {
  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)
  async function refresh() {
    setIsRefreshing(true)
    try {
      const response = await fetch("/api/homey/refresh", { method: "POST" })
      if (response.status === 401) {
        toast.error("Reconnect your Homey account in Profile.")
        router.push("/control/settings/profile")
        return
      }
      if (!response.ok) throw new Error()
      const { failed, total } = await response.json()
      if (failed)
        toast.warning(
          `Could not sync ${failed} of ${total} Homeys. Check their connection and try again.`
        )
      else toast.success("Homeys refreshed")
      router.refresh()
    } catch {
      toast.error("Could not refresh Homeys. Try again later.")
    } finally {
      setIsRefreshing(false)
    }
  }
  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-2"
      onClick={refresh}
      disabled={isRefreshing}
    >
      <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin" : ""}`} />
      Refresh
    </Button>
  )
}
