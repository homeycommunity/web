import Link from "next/link"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

export function AppPlus() {
  return (
    <Button asChild>
      <Link href="/control/apps/new">
        <Plus aria-hidden />
        New app
      </Link>
    </Button>
  )
}
