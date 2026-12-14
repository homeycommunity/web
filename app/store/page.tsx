import Link from "next/link"
import { Download } from "lucide-react"

import { catalog } from "@/lib/catalog"
import { Button } from "@/components/ui/button"
import { PageHeading } from "@/components/page-heading"

import { Browse } from "./browse"

export const dynamic = "force-dynamic"
export const metadata = { title: "Community App Store" }
export default async function StorePage() {
  const apps = await catalog().catch(() => null)
  return (
    <main className="container py-10 md:py-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6">
        <PageHeading
          eyebrow="Community library"
          title="App Store"
          description="Explore apps, supported devices and Flow cards from Homey developers."
        />
        <Button asChild variant="outline" className="mb-6">
          <Link href="/download">
            <Download />
            Get the installer
          </Link>
        </Button>
      </div>
      {apps ? (
        <Browse apps={apps} />
      ) : (
        <p className="sheet" role="alert">
          The catalog is unavailable.{" "}
          <a href="/store" className="underline">
            Reload the store
          </a>
        </p>
      )}
    </main>
  )
}
