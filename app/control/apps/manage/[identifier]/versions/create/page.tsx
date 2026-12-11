import { auth } from "@/auth"
import { PrismaClient } from "@prisma/client"
import { Upload } from "lucide-react"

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

  const prisma = new PrismaClient()
  const session = await auth()
  const user = await prisma.user.findUnique({
    where: {
      email: session?.user?.email!,
    },
  })

  const app = await prisma.app.findFirst({
    where: {
      author: {
        id: user?.id,
      },
      identifier,
    },
    include: {
      versions: true,
    },
  })

  if (!app) {
    return (
      <section className="container max-w-3xl mx-auto py-10">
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
        <PageHeading
          title="New version"
          description={"Publish a release for " + app.name}
        />
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Upload className="size-5 text-primary" />
              <CardTitle>Upload New Version</CardTitle>
            </div>
            <CardDescription>
              Upload a new version of your app package (.tar.gz)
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
