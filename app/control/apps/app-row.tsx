"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { App, AppVersion } from "@prisma/client"
import axios from "axios"
import { Trash, UploadCloud } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TableCell, TableRow } from "@/components/ui/table"

export function AppRow({
  app,
}: {
  app: App & { versions: Pick<AppVersion, "version">[] }
}) {
  const router = useRouter()
  const [identifier, setIdentifier] = useState("")
  const href = "/control/apps/manage/" + encodeURIComponent(app.identifier)
  return (
    <TableRow key={app.id}>
      <TableCell>
        <Link href={href} className="font-bold hover:text-primary">
          {app.name}
        </Link>
      </TableCell>
      <TableCell>
        <Link href={href} className="text-muted-foreground hover:underline">
          {app.identifier}
        </Link>
      </TableCell>
      <TableCell>{app.versions[0]?.version ?? "Unpublished"}</TableCell>
      <TableCell width="100">
        <Button size="sm" variant="outline" asChild>
          <Link
            aria-label={"Upload a version of " + app.name}
            href={href + "/versions/create"}
          >
            <UploadCloud />
          </Link>
        </Button>
      </TableCell>
      <TableCell width="100">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              aria-label={"Delete " + app.name}
              size="sm"
              variant="destructive"
            >
              <Trash />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Remove app</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor={app.id} className="text-right">
                  Identifier
                </Label>
                <Input
                  id={app.id}
                  value={identifier}
                  onInput={(e) => setIdentifier(e.currentTarget.value)}
                  className="col-span-3"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation()
                  if (identifier !== app.identifier) {
                    toast.error("Identifier does not match", {
                      description: "Please enter the correct identifier",
                    })
                  } else {
                    axios
                      .delete("/api/control/apps/remove", {
                        data: {
                          id: app.id,
                        },
                      })
                      .then(() => {
                        router.refresh()
                      })
                  }
                }}
              >
                Confirm delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TableCell>
    </TableRow>
  )
}
