import { auth } from "@/auth"

import { siteConfig } from "@/config/site"

import { Brand } from "./brand"
import { Icons } from "./icons"
import { MainNav } from "./main-nav"
import { SessionMenu } from "./session-menu"
import SignIn from "./sign-in"
import { ThemeToggle } from "./theme-toggle"

export async function SiteHeader() {
  const session = await auth()
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-xl">
      <div className="container flex h-[68px] items-center justify-between gap-1 max-sm:px-3 xl:h-20">
        <Brand />
        <div className="order-last xl:order-none">
          <MainNav signedIn={!!session?.user} />
        </div>
        <div className="ml-auto flex items-center gap-1 xl:ml-0">
          <a
            aria-label="GitHub"
            href={siteConfig.links.github}
            className="hidden size-10 place-items-center rounded-full hover:bg-muted sm:grid"
          >
            <Icons.gitHub className="size-5" />
          </a>
          <ThemeToggle />
          <div className="mx-3 hidden h-6 w-px bg-border sm:block" />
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
