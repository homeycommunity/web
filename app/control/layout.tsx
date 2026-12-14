"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Blocks,
  House,
  KeyRound,
  LayoutGrid,
  PanelsTopLeft,
  UserRound,
  Workflow,
} from "lucide-react"

import { cn } from "@/lib/utils"

const links = [
  { href: "/control", title: "Overview", Icon: LayoutGrid },
  { href: "/control/dashboards", title: "Dashboards", Icon: PanelsTopLeft },
  { href: "/flows", title: "Flow Studio", Icon: Workflow },
  { href: "/control/homeys", title: "My Homeys", Icon: House },
  { href: "/control/apps", title: "My apps", Icon: Blocks },
  { href: "/control/settings/api-keys", title: "API keys", Icon: KeyRound },
  { href: "/control/settings/profile", title: "Profile", Icon: UserRound },
]
export default function Workspace({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return (
    <div className="container grid min-w-0 gap-4 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow mb-4 hidden px-3 lg:block">Workspace</p>
        <nav
          aria-label="Workspace"
          className="grid grid-cols-3 gap-1 rounded-2xl border bg-card p-1.5 sm:grid-cols-7 lg:grid-cols-1 lg:p-2"
        >
          {links.map(({ href, title, Icon }) => {
            const active =
              path === href ||
              (href !== "/control" && path.startsWith(href + "/"))
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-xs font-semibold lg:flex-row lg:gap-3 lg:p-3 lg:text-sm",
                  active
                    ? "bg-secondary text-secondary-foreground ring-1 ring-inset ring-primary/25"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon aria-hidden className="size-4" />
                {title}
              </Link>
            )
          })}
        </nav>
      </aside>
      <div className="min-w-0 [&>.container]:mx-0 [&>.container]:p-0">
        {children}
      </div>
    </div>
  )
}
