import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/auth"

import { pendingConfirmation } from "@/lib/homey-confirmation"
import { oauthCookie } from "@/lib/homey-oauth"
import { Card } from "@/components/ui/card"

import { ConfirmationCode } from "./confirmation-code"

export default async function ConfirmHomey() {
  const userId = (await auth())?.user?.id
  const [tab, key] = (await cookies()).get(oauthCookie)?.value.split(".") ?? []
  const code = userId && key && (await pendingConfirmation(userId, key))
  if (!code) redirect("/control/settings/profile?homey=invalid")

  return (
    <main className="container max-w-lg py-12">
      <Card className="space-y-4 p-6">
        <h1 className="text-xl font-semibold">Return to your profile</h1>
        <p>
          Check the tab where you started connecting Homey. If it’s still
          waiting, paste this code there within five minutes.
        </p>
        <ConfirmationCode tab={tab} code={code} />
        <p className="text-sm text-muted-foreground">
          Keep this code private. Once connected, you can close this tab.
        </p>
      </Card>
    </main>
  )
}
