import { withSentryConfig } from "@sentry/nextjs/config"

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { cpus: 2 },
  // Resolve optional schema adapters only when Hono uses them.
  serverExternalPackages: ["hono-openapi"],
  env: {
    NEXT_PUBLIC_URL: process.env.AUTH_URL,
  },
}

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: "homey-community",
  project: "homey-community-space-web",
  sentryUrl:
    "https://5b0bcee242be41659694c7945fe4f51e@glitchtip-p0wwc080go88cs4w0goksks0.homeycommunity.space/",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  tunnelRoute: "/monitoring",
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  webpack: {
    reactComponentAnnotation: { enabled: true },
    treeshake: { removeDebugLogging: true },
    automaticVercelMonitors: true,
  },
})
