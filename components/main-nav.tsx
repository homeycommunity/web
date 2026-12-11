"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { House, Menu } from "lucide-react"

import { siteConfig } from "../config/site"
import { cn } from "../lib/utils"
import { NavItem } from "../types/nav"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"

export function MainNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  const links = items.map(({ href, title, target }) => {
    if (!href) return null
    const active = pathname === href || pathname.startsWith(href + "/")
    return (
      <Link
        key={href}
        href={href}
        target={target}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
          active ? "bg-secondary text-foreground" : "text-muted-foreground"
        )}
      >
        {title}
      </Link>
    )
  })
  return (
    <nav aria-label="Main" className="flex items-center gap-2 lg:gap-5">
      <Link
        href="/"
        aria-label={siteConfig.name}
        className="flex items-center gap-2 font-bold"
      >
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <House className="size-5" aria-hidden />
        </span>
        <span className="hidden whitespace-nowrap tracking-tight md:inline">
          {siteConfig.name}
        </span>
      </Link>
      <div className="lg:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Main menu"
            className="grid size-10 place-items-center rounded-lg hover:bg-muted"
          >
            <Menu />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {links.map(
              (link) =>
                link && (
                  <DropdownMenuItem key={link.key} asChild>
                    {link}
                  </DropdownMenuItem>
                )
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="hidden gap-1 lg:flex">{links}</div>
    </nav>
  )
}
