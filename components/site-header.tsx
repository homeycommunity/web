"use server"

import { auth } from "../auth"
import { siteConfig } from "../config/site"
import { Icons } from "./icons"
import { MainNav } from "./main-nav"
import { SessionMenu } from "./session-menu"
import SignIn from "./sign-in"
import { ThemeToggle } from "./theme-toggle"
import { buttonVariants } from "./ui/button"

export async function SiteHeader() {
  const session = await auth()
  const items = siteConfig.mainNav.filter(
    (item) => !item.needsAuth || session?.user
  )
  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
      <div className="container flex h-[4.5rem] items-center justify-between px-3 md:px-6">
        <MainNav items={items} />
        <div className="flex items-center gap-0.5 sm:gap-1">
          {[
            {
              title: "Discord",
              href: siteConfig.links.discord,
              Icon: Icons.discord,
            },
            {
              title: "GitHub",
              href: siteConfig.links.github,
              Icon: Icons.gitHub,
            },
          ].map(({ title, href, Icon }) => (
            <a
              key={title}
              aria-label={title}
              title={title}
              href={href}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ size: "icon", variant: "ghost" })}
            >
              <Icon />
            </a>
          ))}
          <ThemeToggle />
          {session?.user ? (
            <SessionMenu session={{ name: session.user.name }} />
          ) : (
            <SignIn />
          )}
        </div>
      </div>
    </header>
  )
}
