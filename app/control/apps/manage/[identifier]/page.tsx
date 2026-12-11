import { auth } from "@/auth"
import { PrismaClient } from "@prisma/client"
import { AlertCircle } from "lucide-react"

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
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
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
        <PageHeading
          title="Manage app"
          description={"Update the details for " + app.name}
        />
        <Card>
          <CardHeader>
            <CardTitle>App Details</CardTitle>
            <CardDescription>
              Make changes to your app&apos;s information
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
