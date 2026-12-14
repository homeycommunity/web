import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { AlertCircle, ArrowLeft } from "lucide-react"

import { prisma } from "@/lib/prisma"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { PageHeading } from "@/components/page-heading"

import { PageForm as Form } from "./form"

export const dynamic = "force-dynamic"
export default async function ControlAppsManagePage({
  params,
}: {
  params: Promise<{ identifier: string }>
}) {
  const { identifier } = await params

  const userId = (await auth())?.user?.id
  if (!userId) redirect("/")
  const app = await prisma.app.findFirst({
    where: { authorId: userId, identifier },
  })

  if (!app) {
    return (
      <section className="container mx-auto max-w-3xl py-10">
        <Card className="border-destructive">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="size-5 text-destructive" />
              <CardTitle className="text-destructive">App Not Found</CardTitle>
            </div>
            <CardDescription>
              The app with identifier &quot;{identifier}&quot; could not be
              found or you don&apos;t have access to it.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    )
  }

  return (
    <section className="container max-w-3xl">
      <div>
        <Link
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"
          href="/control/apps"
        >
          <ArrowLeft className="size-4" />
          My apps
        </Link>
        <PageHeading
          title="Manage app"
          description={"Update the details for " + app.name}
        />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-secondary p-4">
          <code className="break-all text-sm">{app.identifier}</code>
          <Link
            className="text-sm font-bold text-secondary-foreground hover:underline"
            href={
              "/control/apps/manage/" +
              encodeURIComponent(app.identifier) +
              "/versions/create"
            }
          >
            Upload new version →
          </Link>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Store listing</CardTitle>
            <CardDescription>
              This is how the app appears in the community store.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form app={app} />
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
