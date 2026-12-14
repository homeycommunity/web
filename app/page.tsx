import Link from "next/link"
import { auth } from "@/auth"
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  LayoutDashboard,
  ShoppingBag,
  UsersRound,
} from "lucide-react"

import { siteConfig } from "@/config/site"
import { Button } from "@/components/ui/button"
import { HomeIllustration } from "@/components/home-illustration"
import { Icons } from "@/components/icons"
import { McpMark, PortalArt } from "@/components/portal-art"

import { LatestApps } from "./store/latest-apps"

export const dynamic = "force-dynamic"

export default async function IndexPage() {
  const signedIn = !!(await auth())?.user
  const destinations = [
    {
      type: "store",
      title: "App Store",
      description: "Discover apps built by the community.",
      href: "/store",
      Icon: ShoppingBag,
    },
    {
      type: "dashboard",
      title: "Dashboards",
      description: "Design a control panel for every room.",
      href: signedIn ? "/control/dashboards" : "/dashboards",
      Icon: LayoutDashboard,
    },
    {
      type: "mcp",
      title: "MCP server",
      description: "Connect AI assistants to your Homey Flows.",
      href: "/mcp",
      Icon: McpMark,
    },
  ] as const
  return (
    <main className="overflow-hidden">
      <div className="container">
        <section className="relative grid items-center gap-8 pb-10 pt-12 lg:grid-cols-[.96fr_1.04fr] lg:gap-0 lg:py-14">
          <div className="relative z-10 mx-auto max-w-[620px] text-center lg:mx-0 lg:text-left">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[.08] px-3 py-1.5 text-xs font-bold tracking-wide text-primary">
              <UsersRound className="size-4" aria-hidden />
              Built by the community
            </p>
            <h1 className="text-[clamp(2rem,9.5vw,5rem)] font-extrabold leading-[1.06] tracking-[-.051em] [word-spacing:.04em] lg:text-[clamp(3.3rem,5.35vw,4.7rem)]">
              Smarter homes.
              <br />
              <span className="text-spectrum">Built together.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-[510px] text-pretty leading-[1.65] text-muted-foreground sm:text-lg lg:mx-0 lg:pr-2">
              Explore community apps, build custom dashboards and connect Homey
              to your favorite AI tools.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Button
                asChild
                size="lg"
                className="max-sm:px-4 max-[365px]:px-2.5"
              >
                <Link href="/store">
                  Explore apps <ArrowRight />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="max-sm:px-4 max-[365px]:px-2.5"
              >
                <a
                  href={siteConfig.links.discord}
                  rel="noreferrer"
                  target="_blank"
                >
                  <Icons.discord className="!size-5" /> Join Discord
                </a>
              </Button>
            </div>
          </div>
          <HomeIllustration />
        </section>
        <section
          aria-label="Explore Homey Community Space"
          className="relative grid gap-4 md:grid-cols-3 lg:gap-5"
        >
          {destinations.map(({ href, title, description, Icon, type }) => (
            <Link
              className={"portal group portal-" + type}
              href={href}
              key={href}
            >
              <PortalArt type={type} />
              <div className="relative z-10">
                <span className="portal-icon">
                  <Icon className="size-6" />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold">{title}</h2>
                <p className="mt-2 max-w-[64%] text-pretty text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              </div>
              <ArrowUpRight
                aria-hidden
                className="absolute right-4 top-4 size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
              />
            </Link>
          ))}
        </section>
        <LatestApps />
        <aside className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-3xl border bg-gradient-to-r from-secondary to-card p-7 md:p-10">
          <div>
            <h2 className="section-title">Help shape the community</h2>
            <p className="mt-2 text-muted-foreground">
              Suggest a feature, share your app or help cover hosting costs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <Link href="/roadmap">
                Community <ArrowRight />
              </Link>
            </Button>
            <Button asChild>
              <a
                href="https://paypal.me/dominicvonk"
                target="_blank"
                rel="noreferrer"
              >
                <Heart />
                Donate
              </a>
            </Button>
          </div>
        </aside>
      </div>
    </main>
  )
}
