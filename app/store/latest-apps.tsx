import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { recentApps } from "@/lib/catalog"

import { AppCard } from "./app-card"

export async function LatestApps() {
  const apps = await recentApps().catch(() => [])
  if (!apps.length) return null
  return (
    <section className="mt-14">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Recently updated</h2>
        <Link
          href="/store?sort=recent"
          className="flex items-center gap-2 text-sm font-bold text-primary"
        >
          View all apps <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {apps.map((app) => (
          <AppCard app={app} compact key={app.identifier} />
        ))}
      </div>
    </section>
  )
}
