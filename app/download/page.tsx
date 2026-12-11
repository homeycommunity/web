import { Octokit } from "@octokit/rest"
import { Apple, Computer, Download } from "lucide-react"

import { siteConfig } from "@/config/site"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeading } from "@/components/page-heading"

export const fetchCache = "force-no-store"
export const dynamic = "force-dynamic"

export default async function DownloadPage() {
  const octokit = new Octokit({
    auth: process.env.GITHUB_TOKEN,
  })

  const release = await octokit.repos
    .getLatestRelease({ repo: "desktop", owner: "homeycommunity" })
    .then((response) => response.data)
    .catch(() => null)
  return (
    <section className="container max-w-5xl px-5 py-10">
      <PageHeading
        title="Desktop installer"
        description="Choose your computer’s operating system to install the Community Store on your Homey."
      />
      {release ? (
        <p className="mb-4 inline-block rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
          Version {release.tag_name}
        </p>
      ) : (
        <p role="alert" className="mb-4">
          We couldn’t load the latest release.{" "}
          <a className="underline" href="/download">
            Try again
          </a>
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {[
          { platform: "Windows", extension: ".exe", Icon: Computer },
          { platform: "macOS", extension: ".dmg", Icon: Apple },
        ].map(({ platform, extension, Icon }) => {
          const asset = release?.assets.find((asset) =>
            asset.name.toLowerCase().endsWith(extension)
          )
          return (
            <Card key={platform}>
              <CardContent className="space-y-5 p-6">
                <Icon
                  aria-hidden
                  className="size-14 rounded-2xl bg-secondary p-3 text-secondary-foreground"
                />
                <h2 className="text-2xl font-bold">{platform}</h2>
                {asset ? (
                  <Button asChild>
                    <a href={asset.browser_download_url}>
                      <Download aria-hidden /> Download for {platform}
                    </a>
                  </Button>
                ) : (
                  <a
                    className="block underline"
                    href="https://github.com/homeycommunity/desktop/releases"
                  >
                    Installer unavailable. Check releases
                  </a>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
      <div className="my-10">
        <h2 className="text-2xl font-bold text-center mb-8">Troubleshooting</h2>
        <Card className="bg-card">
          <CardContent className="p-6">
            <Accordion type="single" collapsible>
              <AccordionItem value="install-blocked">
                <AccordionTrigger>
                  Windows Smartscreen blocks the installation
                </AccordionTrigger>
                <AccordionContent>
                  <p>
                    This is a common security feature in Windows. To proceed
                    with the installation:
                  </p>
                  <ol className="list-decimal ml-6 mt-2 space-y-2">
                    <li>
                      Click &quot;More info&quot; when the SmartScreen popup
                      appears
                    </li>
                    <li>
                      Click &quot;Run anyway&quot; to proceed with the
                      installation
                    </li>
                    <li>
                      The app is safe and signed, but Windows may show this
                      warning for new applications
                    </li>
                  </ol>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="macos-unidentified">
                <AccordionTrigger>
                  macOS says the app is from an unidentified developer
                </AccordionTrigger>
                <AccordionContent>
                  <p>To open the app on macOS:</p>
                  <ol className="list-decimal ml-6 mt-2 space-y-2">
                    <li>Right-click (or Control-click) the app icon</li>
                    <li>Select &quot;Open&quot; from the context menu</li>
                    <li>Click &quot;Open&quot; in the dialog box</li>
                    <li>The app will now open and remember your choice</li>
                  </ol>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="macos-damaged">
                <AccordionTrigger>
                  macOS says the app is damaged and can&apos;t be opened
                </AccordionTrigger>
                <AccordionContent>
                  <p>To open the app on macOS:</p>
                  <ol className="list-decimal ml-6 mt-2 space-y-2">
                    <li>Open the Terminal app</li>
                    <li>Run the following command:</li>
                    <li>
                      <code>xattr -c homeycommunity-desktop.app</code>
                    </li>
                    <li>Click on the app icon to open it</li>
                    <li>The app will now open</li>
                  </ol>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="homey-not-found">
                <AccordionTrigger>
                  Installer can&apos;t find my Homey
                </AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal ml-6 mt-2 space-y-2">
                    <li>
                      Ensure your computer and Homey are on the same network
                    </li>
                    <li>
                      Check if your Homey is online and functioning properly
                    </li>
                    <li>Try disabling VPN or firewall temporarily</li>
                    <li>Restart your Homey if the issue persists</li>
                  </ol>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="installation-fails">
                <AccordionTrigger>
                  Installation fails or times out
                </AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal ml-6 mt-2 space-y-2">
                    <li>Check your internet connection</li>
                    <li>Ensure your Homey has enough free space</li>
                    <li>Try restarting both your Homey and the installer</li>
                    <li>
                      If the issue persists, check the Homey app logs for more
                      details
                    </li>
                  </ol>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <p className="text-lg text-muted-foreground">
          Still need help? Join our{" "}
          <a
            target="_blank"
            href={siteConfig.links.discord}
            className="text-primary underline transition-colors"
          >
            Discord
          </a>{" "}
          community for support.
        </p>
      </div>
    </section>
  )
}
