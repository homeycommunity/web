import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  CodeXml,
  Download,
  Heart,
  Map,
} from "lucide-react"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { HomeIllustration } from "@/components/home-illustration"

export const dynamic = "force-dynamic"
const resources = [
  {
    title: "Community apps",
    href: "/store",
    Icon: Blocks,
    description:
      "Find device integrations and see which Flow cards each app adds.",
  },
  {
    title: "Developer tools",
    href: "/docs/api",
    Icon: CodeXml,
    description: "Read the API reference and try requests in your browser.",
  },
  {
    title: "Project roadmap",
    href: "/roadmap",
    Icon: Map,
    description: "Check the status of community features and upcoming work.",
  },
]
export default function IndexPage() {
  return (
    <main className="container py-5 md:py-9">
      <section className="grid items-center overflow-hidden rounded-[2rem] bg-[#0b2936] px-6 pt-9 text-white sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:py-12 lg:pl-16">
        <div>
          <p className="eyebrow flex items-center gap-2 text-[#7de5c5]">
            <span className="h-px w-6 bg-current" />
            Homey Community Space
          </p>
          <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.06] tracking-[-0.05em] sm:text-5xl lg:text-6xl">
            More ways to use <span className="text-[#7de5c5]">your Homey.</span>
          </h1>
          <p className="mt-5 max-w-md text-pretty leading-7 text-slate-200 md:text-lg">
            Discover community apps, build a dashboard for each room and run
            your favorite Homey Flows.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/store"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full bg-[#7de5c5] text-[#082c32] hover:bg-[#a1f2dc] sm:w-auto"
              )}
            >
              Browse apps <ArrowRight aria-hidden />
            </Link>
            <Link
              href="/download"
              className={cn(
                buttonVariants({ size: "lg", variant: "ghost" }),
                "w-full border border-white/30 text-white hover:bg-white/10 hover:text-white sm:w-auto"
              )}
            >
              <Download aria-hidden />
              Get the installer
            </Link>
          </div>
        </div>
        <HomeIllustration />
      </section>
      <div className="mb-5 mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight">
          Explore the community
        </h2>
        <a
          href={siteConfig.links.github}
          className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          GitHub <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {resources.map(({ title, href, Icon, description }) => (
          <Link className="surface-link group" key={href} href={href}>
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                <Icon aria-hidden className="size-5" />
              </span>
              <ArrowRight
                aria-hidden
                className="size-5 text-muted-foreground group-hover:text-primary"
              />
            </div>
            <h3 className="mb-2 mt-5 text-lg font-bold">{title}</h3>
            <p className="text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </Link>
        ))}
      </div>
      <aside className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-muted p-5 text-center text-sm">
        <Heart aria-hidden className="size-4 text-primary" />
        Donations help keep the store running.
        <a
          className="font-semibold text-primary underline underline-offset-4"
          href="https://paypal.me/dominicvonk"
          target="_blank"
          rel="noreferrer"
        >
          Donate via PayPal
        </a>
      </aside>
    </main>
  )
}
