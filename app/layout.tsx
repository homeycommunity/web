import "@/styles/globals.css"

import type { Metadata, Viewport } from "next"
import Link from "next/link"

import { siteConfig } from "@/config/site"
import { fontSans } from "@/lib/fonts"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"
import { Brand } from "@/components/brand"
import { SiteHeader } from "@/components/site-header"
import { ThemeProvider } from "@/components/theme-provider"

import Providers from "./providers"

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: "/mark.svg",
    apple: "/apple-touch-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "#090b14" },
  ],
}

interface RootLayoutProps {
  children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <>
      <html lang="en" suppressHydrationWarning>
        <head />
        <body
          className={cn(
            "min-h-screen bg-background antialiased",
            fontSans.variable
          )}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <Providers>
              <div className="relative flex min-h-screen flex-col">
                <a
                  href="#content"
                  className="sr-only z-50 rounded-lg bg-card p-4 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
                >
                  Skip to content
                </a>
                <SiteHeader />
                <div
                  id="content"
                  tabIndex={-1}
                  className="flex-1 focus:outline-none"
                >
                  {children}
                </div>
                <footer className="mt-16 border-t bg-card/40">
                  <div className="container flex flex-wrap items-center justify-between gap-5 py-8 text-sm">
                    <Brand />
                    <nav
                      aria-label="Footer"

                      className="flex flex-wrap gap-x-6 gap-y-3 text-muted-foreground"
                    >
                      <Link className="hover:text-primary" href="/download">
                        Installer
                      </Link>
                      <Link className="hover:text-primary" href="/flows">
                        Flow Studio
                      </Link>
                      <Link className="hover:text-primary" href="/mcp">
                        MCP
                      </Link>
                      <Link className="hover:text-primary" href="/roadmap">
                        Roadmap
                      </Link>
                      <Link className="hover:text-primary" href="/docs/api">
                        API docs
                      </Link>
                      <a
                        className="hover:text-primary"
                        href={siteConfig.links.github}
                      >
                        GitHub
                      </a>
                      <a
                        className="hover:text-primary"
                        href={siteConfig.links.discord}
                      >
                        Discord
                      </a>
                    </nav>
                  </div>
                </footer>
              </div>
              <Toaster />
            </Providers>
          </ThemeProvider>
        </body>
      </html>
    </>
  )
}
