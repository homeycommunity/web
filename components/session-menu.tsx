"use client"

import { useRouter } from "next/navigation"
import { BlocksIcon, Key, User, UserCog } from "lucide-react"

import Logout from "./logout"
import { buttonVariants } from "./ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"

interface SessionMenuProps {
  session: {
    name?: string | null
  }
}

export const SessionMenu = ({ session }: SessionMenuProps) => {
  const router = useRouter()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={session.name || "Account"}
        className={buttonVariants({
          size: "sm",
          variant: "ghost",
          className:
            "rounded-full text-sm font-medium hover:bg-primary/10 transition-colors h-10 px-3 gap-3",
        })}
      >
        <User className="size-6" />
        <span className="hidden max-w-[100px] truncate sm:inline-block">
          {session?.name || "Account"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="mt-2 w-48 rounded-xl border border-primary/10 bg-popover"
        sideOffset={8}
      >
        <DropdownMenuItem
          onClick={() => router.push("/control")}
          className="cursor-pointer gap-2 py-2.5"
        >
          <User className="size-4" />
          My workspace
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push("/control/settings/profile")}
          className="cursor-pointer rounded-lg px-3 py-2.5 transition-colors hover:bg-primary/10"
        >
          <UserCog className="mr-2 size-4" />
          Profile Settings
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push("/control/apps")}
          className="cursor-pointer rounded-lg px-3 py-2.5 transition-colors hover:bg-primary/10"
        >
          <BlocksIcon className="mr-2 size-4" />
          My Apps
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => router.push("/control/settings/api-keys")}
          className="cursor-pointer rounded-lg px-3 py-2.5 transition-colors hover:bg-primary/10"
        >
          <Key className="mr-2 size-4" />
          API Keys
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <Logout />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
