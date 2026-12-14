export type SiteConfig = typeof siteConfig

export const siteConfig = {
  name: "Homey Community Space",
  description:
    "Explore community apps, design your Homey dashboard and connect Flows to your favorite tools.",
  mainNav: [
    { title: "Home", href: "/" },
    { title: "App Store", href: "/store" },
    { title: "Dashboards", href: "/dashboards" },
    { title: "Flows", href: "/flows" },
    { title: "MCP", href: "/mcp" },
    { title: "Community", href: "/roadmap" },
  ],
  resources: [
    { title: "Desktop installer", href: "/download" },
    { title: "API reference", href: "/docs/api" },
    { title: "Discord", href: "/discord" },
    { title: "GitHub", href: "https://github.com/homeycommunity" },
  ],
  links: {
    discord: "/discord",
    github: "https://github.com/homeycommunity",
  },
}
