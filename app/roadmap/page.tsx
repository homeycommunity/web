import Link from "next/link"
import { auth } from "@/auth"
import {
  ArrowUpRight,
  CircleCheck,
  Code2,
  MessageCircle,
  PackagePlus,
} from "lucide-react"

import { features } from "@/config/features"
import { siteConfig } from "@/config/site"
import { Button } from "@/components/ui/button"
import SignIn from "@/components/sign-in"

import { LatestApps } from "../store/latest-apps"

export const metadata = { title: "Community and roadmap" }
export default async function RoadmapPage() {
  const signedIn = !!(await auth())?.user
  return (
    <main className="container py-10 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <section>
          <p className="eyebrow mb-4">Community</p>
          <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">
            What should we
            <br />
            <span className="text-spectrum">build together?</span>
          </h1>
          <p className="my-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
            Show us your dashboard, find a tester for your app or tell us which
            device you want to connect next.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <a href={siteConfig.links.discord}>
                <MessageCircle /> Join Discord
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={siteConfig.links.github}>
                <Code2 /> Explore GitHub
              </a>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4 border-t pt-6">
            <PackagePlus aria-hidden className="size-7 text-primary" />
            <h2 className="mr-auto text-lg font-bold">Share your own app</h2>
            {signedIn ? (
              <Button asChild variant="outline">
                <Link href="/control/apps">
                  My apps <ArrowUpRight />
                </Link>
              </Button>
            ) : (
              <SignIn label="Sign in to publish" redirectTo="/control/apps" />
            )}
          </div>
        </section>
        <section className="sheet bg-gradient-to-br from-secondary via-card to-card">
          <h2 className="section-title">Community roadmap</h2>
          <p className="mb-3 mt-2 text-sm text-muted-foreground">
            Available now
          </p>
          {features.map(({ feature, href }) => (
            <Link
              className="flex items-center gap-3 border-b py-4 font-bold hover:text-primary"
              key={href}
              href={href}
            >
              <CircleCheck className="size-5 shrink-0 text-teal-700 dark:text-teal-300" />
              {feature}
              <ArrowUpRight className="ml-auto size-4 shrink-0" />
            </Link>
          ))}
          <a
            className="mt-5 inline-block text-sm font-bold text-primary hover:underline"
            href={siteConfig.links.discord}
          >
            Suggest the next feature on Discord →
          </a>
        </section>
      </div>
      <LatestApps />
    </main>
  )
}
