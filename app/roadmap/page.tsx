import { features } from "@/config/features"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PageHeading } from "@/components/page-heading"

export const dynamic = "force-dynamic"

export default function RoadmapPage() {
  return (
    <section className="container max-w-5xl py-10">
      <div>
        <PageHeading
          title="Roadmap"
          description="Follow progress on community features and see what’s planned."
        />
        <Card>
          <CardHeader>
            <CardTitle>Feature Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Feature</TableHead>
                  <TableHead className="w-[200px]">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {features.map((feature, index) => (
                  <TableRow key={index}>
                    <TableHead className="text-center">
                      <span
                        className="text-xl"
                        title={
                          feature.done
                            ? "Finished"
                            : feature.doing
                              ? "In progress"
                              : "Planned"
                        }
                      >
                        {feature.done ? "✅" : feature.doing ? "🏃" : "🗓️"}
                      </span>
                    </TableHead>
                    <TableHead className="font-medium">
                      {feature.feature}
                    </TableHead>
                    <TableHead>
                      <span
                        className={
                          feature.done
                            ? "text-green-500 dark:text-green-400"
                            : feature.doing
                              ? "text-blue-500 dark:text-blue-400"
                              : "text-muted-foreground"
                        }
                      >
                        {feature.done
                          ? "Finished"
                          : feature.doing
                            ? "In progress"
                            : "Not started"}
                      </span>
                    </TableHead>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="text-center text-muted-foreground">
          <p>
            Have a feature request? Join our Discord community to share your
            ideas!
          </p>
        </div>
      </div>
    </section>
  )
}
