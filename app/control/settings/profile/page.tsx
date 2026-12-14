import { Metadata } from "next"
import { redirect } from "next/navigation"
import { auth } from "@/auth"

import { homeySignInMode } from "@/lib/homey-oauth"
import { prisma } from "@/lib/prisma"
import { Card } from "@/components/ui/card"
import { PageHeading } from "@/components/page-heading"
import HomeyConnectionForm from "@/app/control/settings/homey/homey-connection-form"

import { ProfileForm } from "./profile-form"

export const metadata: Metadata = {
  title: "Profile Settings",
  description: "Manage your profile settings and connect your Homey",
}

export const dynamic = "force-dynamic"

const messages = new Map([
  ["connected", "Homey account connected."],
  [
    "partial",
    "Connected. Some Homeys could not finish syncing. Try Refresh in My Homeys.",
  ],
  ["denied", "Homey did not grant access. You can try connecting again."],
  [
    "invalid",
    "The code or sign-in request is invalid or expired. Start again.",
  ],
  [
    "failed",
    "Could not finish connecting to Homey. Try again or contact the site administrator.",
  ],
])

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ homey?: string }>
}) {
  const status = (await searchParams).homey
  const session = await auth()

  if (!session?.user) {
    redirect("/")
  }

  const homeyToken = await prisma.homeyToken.findUnique({
    select: { id: true },
    where: {
      userId: session.user.id,
    },
  })

  return (
    <div className="container max-w-4xl space-y-6 py-6">
      <PageHeading
        title="Profile"
        description="Manage your personal information and Homey connection."
      />
      <Card className="sheet">
        <h2 className="mb-4 text-xl font-semibold">Personal details</h2>
        <ProfileForm user={session.user} />
      </Card>
      <Card className="sheet">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Homey connection</h2>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
            {homeyToken ? "Account linked" : "Not linked"}
          </span>
        </div>
        {status && messages.has(status) && (
          <p className="mb-4" role="status">
            {messages.get(status)}
          </p>
        )}
        <HomeyConnectionForm
          isConnected={!!homeyToken}
          mode={homeySignInMode()}
        />
      </Card>
    </div>
  )
}
