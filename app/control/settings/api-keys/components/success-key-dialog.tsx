import { useState } from "react"
import { Button } from "components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog"

interface SuccessKeyDialogProps {
  apiKey: string | null
  onClose: () => void
}

export function SuccessKeyDialog({ apiKey, onClose }: SuccessKeyDialogProps) {
  const [feedback, setFeedback] = useState("")
  if (!apiKey) return null

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>API Key Created</DialogTitle>
          <DialogDescription>
            Copy your API key now. You won&apos;t be able to see it again.
          </DialogDescription>
        </DialogHeader>
        <div className="p-4 mt-4 bg-muted/50 border rounded-lg break-all font-mono">
          {apiKey}
        </div>
        <p role="status">{feedback}</p>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(apiKey)
                setFeedback("Copied")
              } catch {
                setFeedback("Select and copy the key manually.")
              }
            }}
          >
            Copy key
          </Button>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
