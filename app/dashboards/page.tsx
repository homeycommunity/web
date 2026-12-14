import Link from "next/link"
import { auth } from "@/auth"

import { Button } from "@/components/ui/button"
import { PageHeading } from "@/components/page-heading"
import SignIn from "@/components/sign-in"

import { Playground } from "./playground"

export const metadata = { title: "Dashboard studio" }
export default async function DashboardStudio() {
  const signedIn = !!(await auth())?.user
  return (
    <main className="container space-y-6 py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-x-5">
        <PageHeading
          eyebrow="Interactive preview"
          title="Dashboard studio"
          description="Try a layout with sample devices. Your changes here stay in this browser."
        />
        <div className="mb-6">
          {signedIn ? (
            <Button asChild>
              <Link href="/control/dashboards">My dashboards</Link>
            </Button>
          ) : (
            <SignIn
              label="Sign in to connect Homey"
              redirectTo="/control/dashboards"
            />
          )}
        </div>
      </div>
      <Playground />
    </main>
  )
}
