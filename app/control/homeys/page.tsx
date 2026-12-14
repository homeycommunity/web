import { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { ArrowRight, Globe } from "lucide-react"

import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ConnectionStatus } from "@/components/connection-status"
import { PageHeading } from "@/components/page-heading"

import { RefreshHomeys } from "./refresh-homeys"

export const metadata: Metadata = {
  title: "My Homeys",
  description: "Manage your connected Homey devices",
}

export const dynamic = "force-dynamic"

export default async function HomeysPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/")
  }

  const homeyToken = await prisma.homeyToken.findUnique({
    where: {
      userId: session.user.id,
    },
  })

  if (!homeyToken) {
    redirect("/control/settings/profile")
  }

  const homeys = await prisma.homey.findMany({
    where: {
      userId: session.user.id,
    },
  })

  if (homeys.length === 0) {
    return (
      <div className="container max-w-4xl py-6">
        <PageHeading
          title="My Homeys"
          description="No Homeys found. Check your account connection and refresh."
        />
        <RefreshHomeys />
      </div>
    )
  }

  return (
    <div className="container max-w-4xl space-y-6 py-6">
      <div className="flex flex-wrap items-start justify-between">
        <PageHeading
          title="My Homeys"
          description="Check connectivity and manage installed apps."
        />
        <RefreshHomeys />
      </div>
      <div className="grid gap-4">
        {homeys.map((homey) => (
          <Card
            key={homey.homeyId}
            className="sheet bg-gradient-to-br from-secondary to-card"
          >
            <div className="flex items-start justify-between">
              <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
                <h2 className="text-xl font-semibold">
                  {homey.name || homey.homeyId}
                </h2>
                <div className="space-y-2">
                  <ConnectionStatus
                    label="Direct URL"
                    urls={[homey.localUrl, homey.remoteForwardedUrl].filter(
                      (e) => e !== null
                    )}
                    icon={"Wifi"}
                  />

                  {homey.remoteUrl && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Globe className="size-4" />
                      <span>Remote URL: {homey.remoteUrl}</span>
                    </div>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/control/homeys/${homey.homeyId}`}>
                  <ArrowRight className="size-4" />
                  <span className="sr-only">
                    View {homey.name || homey.homeyId} details
                  </span>
                </Link>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
