"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Accordion } from "components/ui/accordion"
import { Button } from "components/ui/button"
import { Card, CardContent, CardHeader } from "components/ui/card"
import { Input } from "components/ui/input"
import { Info, Lock } from "lucide-react"

import { obfuscateApiKey } from "@/lib/utils"
import { PageHeading } from "@/components/page-heading"

import { EndpointDocs } from "./components/endpoint-docs"
import type { TransformedEndpoint } from "./lib/fetch-openapi"
import {
  fetchOpenAPISpec,
  transformOpenAPIToEndpoints,
} from "./lib/fetch-openapi"

export const dynamic = "force-dynamic"

export default function ApiDocsPage() {
  const [apiKey, setApiKey] = useState("")
  const [expandedEndpoint, setExpandedEndpoint] = useState<string>("")
  const [paramValues, setParamValues] = useState<
    Record<number, Record<string, string>>
  >({})
  const [isApiKeyVisible, setIsApiKeyVisible] = useState(false)
  const [bodyValues, setBodyValues] = useState<
    Record<number, Record<string, string>>
  >({})
  const [endpoints, setEndpoints] = useState<TransformedEndpoint[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadOpenAPISpec() {
      try {
        setIsLoading(true)
        setError(null)
        const spec = await fetchOpenAPISpec()

        if (!spec || !spec.paths) {
          throw new Error("Invalid OpenAPI specification received")
        }

        const transformedEndpoints = transformOpenAPIToEndpoints(spec)

        if (!transformedEndpoints.length) {
          throw new Error("No endpoints found in the API specification")
        }

        setEndpoints(transformedEndpoints)
      } catch (err) {
        console.error("Failed to load API documentation:", err)
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load API documentation. Please try again later."
        )
      } finally {
        setIsLoading(false)
      }
    }

    loadOpenAPISpec()
  }, [])

  const handleParamChange = (
    endpointIndex: number,
    name: string,
    value: string
  ) => {
    setParamValues((prev) => ({
      ...prev,
      [endpointIndex]: {
        ...(prev[endpointIndex] || {}),
        [name]: value,
      },
    }))
  }

  const handleBodyChange = (
    endpointIndex: number,
    name: string,
    value: string
  ) => {
    setBodyValues((prev) => ({
      ...prev,
      [endpointIndex]: {
        ...(prev[endpointIndex] || {}),
        [name]: value,
      },
    }))
  }

  if (isLoading) {
    return (
      <main className="container py-6">
        <div className="flex items-center justify-center">
          <p className="text-muted-foreground">Loading API documentation...</p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="container py-6">
        <div className="flex flex-col items-center justify-center gap-4">
          <p className="text-red-500">Error: {error}</p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      </main>
    )
  }

  return (
    <main className="container max-w-5xl space-y-6 py-10">
      <PageHeading
        title="API documentation"
        description="Explore the Homey Store API and try requests in your browser."
      />
      <Link
        className="surface-link flex items-center justify-between gap-4"
        href="/mcp"
      >
        <span>
          <strong>Connecting an AI assistant?</strong>
          <span className="mt-1 block text-sm text-muted-foreground">
            Configure the MCP server and grant access to one Flow.
          </span>
        </span>
        <span className="shrink-0 text-sm font-bold text-primary">
          MCP setup →
        </span>
      </Link>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Lock className="size-4" />
            <h2 className="text-lg font-semibold">Authentication</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Input
                aria-label="API key"
                placeholder="Enter your API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="min-w-0 max-w-md font-mono sm:flex-1"
                type={isApiKeyVisible ? "text" : "password"}
              />
              <Button
                variant="outline"
                onClick={() => setIsApiKeyVisible(!isApiKeyVisible)}
              >
                {isApiKeyVisible ? "Hide" : "Show"}
              </Button>
              <Button variant="secondary" onClick={() => setApiKey("")}>
                Clear
              </Button>
            </div>
            <div className="flex items-start gap-4 rounded-lg bg-muted/50 p-4">
              <Info className="mt-0.5 size-5 text-blue-600 dark:text-blue-400" />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Include this header in all API requests:
                </p>
                <code className="rounded bg-muted px-2 py-1 font-mono text-sm">
                  Authorization: Bearer {obfuscateApiKey(apiKey)}
                </code>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Endpoints Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Endpoints</h2>
              <span className="text-sm text-muted-foreground">
                {endpoints.length} available
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {endpoints.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">No endpoints available</p>
            </div>
          ) : (
            <Accordion
              type="single"
              collapsible
              className="w-full"
              value={expandedEndpoint}
              onValueChange={(value) => setExpandedEndpoint(value || "")}
            >
              {endpoints.map((endpoint, index) => (
                <EndpointDocs
                  key={index}
                  endpoint={endpoint}
                  index={index}
                  apiKey={apiKey}
                  paramValues={paramValues[index] || {}}
                  bodyValues={bodyValues[index] || {}}
                  onParamChange={(name, value) =>
                    handleParamChange(index, name, value)
                  }
                  onBodyChange={(name, value) =>
                    handleBodyChange(index, name, value)
                  }
                />
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
