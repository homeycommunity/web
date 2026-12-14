"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "components/ui/button"
import { Card, CardContent } from "components/ui/card"
import { Key } from "lucide-react"

import { ApiKeysTable } from "./components/api-keys-table"
import { CreateKeyDialog } from "./components/create-key-dialog"
import { SuccessKeyDialog } from "./components/success-key-dialog"
import { ApiKey, FormValues, HomeyOption } from "./types"

export function ApiKeysForm({
  homeys,
  startFlow,
}: {
  homeys: HomeyOption[]
  startFlow: boolean
}) {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [newKey, setNewKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(startFlow)
  const [flowOnly, setFlowOnly] = useState(startFlow)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchApiKeys()
  }, [])

  const fetchApiKeys = async () => {
    try {
      const response = await fetch("/api/apikeys")
      if (!response.ok) throw new Error("Failed to fetch API keys")
      const data = await response.json()
      setApiKeys(data)
    } catch (error) {
      setError("Failed to load API keys")
      console.error("Error loading API keys:", error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = useCallback(async (values: FormValues) => {
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/apikeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          noExpiry: values.noExpiry,
          flowHomeyId: values.flowHomeyId,
          flowId: values.flowId,
          scopes: values.scopes,
          expiresAt: values.noExpiry ? null : values.expiresAt?.toISOString(),
        }),
      })

      if (!response.ok) {
        setError(
          response.status === 400
            ? await response.text()
            : "Could not create the key. Check your connection and Homey access."
        )
        return
      }

      const { key, ...data } = await response.json()
      setNewKey(key)
      setApiKeys((current) => [data, ...current])
      setOpen(false)
    } catch (error) {
      setError("Failed to create API key")
      console.error("Error creating API key:", error)
    } finally {
      setIsSubmitting(false)
    }
  }, [])

  const deleteApiKey = async (id: string) => {
    try {
      const response = await fetch(`/api/apikeys?id=${id}`, {
        method: "DELETE",
      })

      if (!response.ok) throw new Error("Failed to delete API key")

      setApiKeys((current) => current.filter((key) => key.id !== id))
    } catch (error) {
      setError("Failed to delete API key")
      console.error("Error deleting API key:", error)
    }
  }

  const formatDate = (date: string | null) => {
    if (!date) return "Never"
    return new Date(date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const handleRevoke = async (key: ApiKey) => {
    await deleteApiKey(key.id)
  }

  return (
    <Card className="w-full bg-card">
      <CardContent className="pt-6">
        {error && !open && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive bg-destructive/15 p-4 text-sm text-destructive"
          >
            {error}
          </div>
        )}
        <div className="mb-6">
          <Button
            disabled={loading}
            onClick={() => {
              setError(null)
              setFlowOnly(false)
              setOpen(true)
            }}
            className="group w-full sm:w-auto"
          >
            <Key className="mr-2 size-4 transition-transform group-hover:scale-110" />
            Create API Key
          </Button>
        </div>

        <ApiKeysTable
          apiKeys={apiKeys}
          loading={loading}
          onRevoke={handleRevoke}
          formatDate={formatDate}
        />
      </CardContent>

      {open && (
        <CreateKeyDialog
          homeys={homeys}
          flowOnly={flowOnly}
          error={error}
          open={open}
          onOpenChange={setOpen}
          onSubmit={onSubmit}
          isSubmitting={isSubmitting}
        />
      )}

      {newKey && (
        <SuccessKeyDialog apiKey={newKey} onClose={() => setNewKey(null)} />
      )}
    </Card>
  )
}
