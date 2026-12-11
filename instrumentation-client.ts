import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: "https://5b0bcee242be41659694c7945fe4f51e@glitchtip-p0wwc080go88cs4w0goksks0.homeycommunity.space/5",
  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
})

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
