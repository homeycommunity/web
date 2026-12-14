import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { ArrowLeft, Upload } from "lucide-react"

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
export default async function ControlAppsCreateVersionPage({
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
            <CardTitle className="text-destructive">App Not Found</CardTitle>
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
          title="New version"
          description={"Publish a release for " + app.name}
        />
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Upload className="size-5 text-primary" />
              <CardTitle>App package</CardTitle>
            </div>
            <CardDescription>
              Choose the .tar.gz archive for{" "}
              <code className="break-all">{app.identifier}</code>.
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
