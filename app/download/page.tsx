import Link from "next/link"
import { Octokit } from "@octokit/rest"
import {
  Apple,
  ArrowUpRight,
  Computer,
  Download,
  PackageOpen,
} from "lucide-react"

import { siteConfig } from "@/config/site"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { PageHeading } from "@/components/page-heading"

export const dynamic = "force-dynamic"
export const metadata = { title: "Desktop installer" }
const releases = "https://github.com/homeycommunity/desktop/releases"
const help = [
  [
    "Windows or macOS blocked the installer",
    "Check the filename and publisher against the project release. If verification fails or macOS reports a damaged file, stop and download a fresh copy from GitHub. Ask the community before opening an unfamiliar file.",
  ],
  [
    "The installer cannot find my Homey",
    "Connect your computer and Homey to the same network. Check that Homey is online and the installer has permission to use your local network.",
  ],
  [
    "The installation timed out",
    "Check the apps on Homey before trying again. If the Community Store is missing, check your internet connection and available space, then reopen the installer.",
  ],
]
export default async function DownloadPage() {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })
  const release = await octokit.repos
    .getLatestRelease({
      repo: "desktop",
      owner: "homeycommunity",
      request: { timeout: 6000 },
    })
    .then((response) => response.data)
    .catch(() => null)
  return (
    <main className="container max-w-5xl py-10 md:py-14">
      <PageHeading
        eyebrow="Community Store"
        title="Desktop installer"
        description="Install the Community Store on your Homey from a Windows PC or Mac on the same network."
      />
      {release ? (
        <a
          href={release.html_url}
          className="mb-5 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground"
        >
          <PackageOpen className="size-4" />
          Release {release.tag_name}
          <ArrowUpRight className="size-4" />
        </a>
      ) : (
        <p role="alert" className="mb-5">
          We couldn’t load the latest release.{" "}
          <a className="text-primary underline" href="/download">
            Try again
          </a>
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            platform: "Windows",
            extension: ".exe",
            Icon: Computer,
            palette: "Ocean",
          },
          {
            platform: "macOS",
            extension: ".dmg",
            Icon: Apple,
            palette: "Aurora",
          },
        ].map(({ platform, extension, Icon, palette }) => {
          const assets = release?.assets.filter((asset) =>
            asset.name.toLowerCase().endsWith(extension)
          )
          return (
            <section
              className="board-canvas min-w-0 space-y-5"
              data-palette={palette}
              key={platform}
            >
              <span className="tile-symbol">
                <Icon />
              </span>
              <h2 className="section-title">{platform}</h2>
              {assets?.length ? (
                assets.map((asset) => (
                  <div key={asset.id} className="space-y-3">
                    <p className="break-all text-sm text-muted-foreground">
                      {asset.name} · {(asset.size / 1048576).toFixed(1)} MB
                    </p>
                    <Button asChild>
                      <a href={asset.browser_download_url}>
                        <Download />
                        Download for {platform}
                      </a>
                    </Button>
                  </div>
                ))
              ) : (
                <a
                  className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
                  href={releases}
                >
                  Check GitHub releases <ArrowUpRight className="size-4" />
                </a>
              )}
            </section>
          )
        })}
      </div>
      <p className="my-8 leading-7 text-muted-foreground">
        Open the installer and follow its prompts to select a Homey. Once
        connected,{" "}
        <Link className="font-bold text-primary hover:underline" href="/store">
          browse community apps
        </Link>
        .
      </p>
      <div className="sheet">
        <h2 className="section-title">Installation help</h2>
        <Accordion type="single" collapsible>
          {help.map(([question, answer]) => (
            <AccordionItem value={question} key={question}>
              <AccordionTrigger className="text-left">
                {question}
              </AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <a
          className="mt-6 inline-block font-bold text-primary hover:underline"
          href={siteConfig.links.discord}
        >
          Ask for help on Discord →
        </a>
      </div>
    </main>
  )
}
