export type SiteConfig = typeof siteConfig

export const siteConfig = {
  name: "Homey Community Space",
  description:
    "Discover community apps, build device dashboards and connect Homey Flows to external services.",
  mainNav: [
    {
      title: "Dashboard",
      href: "/control",
      needsAuth: true,
    },
    {
      title: "Store",
      href: "/store",
    },
    {
      title: "Download",
      href: "/download",
    },
    {
      title: "API Docs",
      href: "/docs/api",
    },
  ],
  links: {
    discord: "/discord",
    github: "https://github.com/homeycommunity",
  },
}
