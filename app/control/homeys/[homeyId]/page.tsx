import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { PageHeading } from "@/components/page-heading"

import { AppsList } from "./apps-list"
import { InstallHCS } from "./install-hcs"

export const dynamic = "force-dynamic"

interface PageProps {
  params: Promise<{
    homeyId: string
  }>
}

export default async function Page({ params: paramsPromise }: PageProps) {
  const params = await paramsPromise

  return (
    <div className="container mx-auto py-10">
      <div className="grid gap-4">
        <PageHeading
          title="Homey apps"
          description="Install and manage apps on your Homey."
        />
        <Card className="pt-6">
          <CardContent>
            <InstallHCS homeyId={params.homeyId} />
            <Separator className="my-4" />
            <AppsList homeyId={params.homeyId} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
