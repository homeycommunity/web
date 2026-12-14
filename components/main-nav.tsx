"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, Menu } from "lucide-react"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"

export function MainNav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname()
  const links = siteConfig.mainNav.map((item) =>
    item.href === "/dashboards" && signedIn
      ? { ...item, href: "/control/dashboards" }
      : item
  )
  const active = (href: string) => path === href || path.startsWith(href + "/")
  const resources = siteConfig.resources.map(({ href, title }) => (
    <DropdownMenuItem key={href} asChild>
      <Link className="cursor-pointer py-2.5" href={href}>
        {title}
      </Link>
    </DropdownMenuItem>
  ))
  return (
    <nav aria-label="Main" className="flex items-center">
      <div className="xl:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Main menu"
            className="grid size-10 place-items-center rounded-lg hover:bg-muted"
          >
            <Menu />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {signedIn && (
              <DropdownMenuItem asChild>
                <Link href="/control">My workspace</Link>
              </DropdownMenuItem>
            )}
            {links.map(({ href, title }) => (
              <DropdownMenuItem key={href} asChild>
                <Link
                  aria-current={active(href) ? "page" : undefined}
                  className="py-2.5"
                  href={href}
                >
                  {title}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            {resources}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="hidden items-stretch gap-5 text-[15px] font-medium text-muted-foreground xl:flex">
        {links.map(({ href, title }) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={cn(
              "relative flex h-20 items-center hover:text-foreground",
              active(href) &&
                "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
            )}
          >
            {title}
          </Link>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              "flex items-center gap-1 hover:text-foreground",
              siteConfig.resources.some(({ href }) => active(href)) &&
                "text-foreground"
            )}
          >
            Resources <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {resources}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  )
}
