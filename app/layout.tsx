import type { Metadata, Viewport } from "next"
import { Cormorant_Garamond, Inter, Quantico } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"

import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { PageTransition } from "@/components/motion/page-transition"
import { DesignModeProvider } from "@/components/design-mode/design-mode-provider"
import { Toaster } from "@/components/ui/sonner"
import { SITE } from "@/lib/site"

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: true,
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "optional",
  preload: true,
})

const quantico = Quantico({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-quantico",
  display: "optional",
  preload: true,
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.name,
    template: `%s · ${SITE.name}`,
  },
  description:
    `${SITE.name} (${SITE.shortName}) — a Bible-Believing, Life-Giving, Charismatic, Pentecostal church. Join our family in worship, community, and growth.`,
  keywords: [
    SITE.shortName,
    SITE.name,
    "church Accra",
    "Apostle Henry Ampomah-Boateng",
    "Pentecostal church Ghana",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: "/",
    siteName: `${SITE.name} (${SITE.shortName})`,
    title: `${SITE.name} | ${SITE.shortName}`,
    description: `${SITE.name} (${SITE.shortName}) — a Bible-Believing, Life-Giving, Charismatic, Pentecostal church. Join our family in worship, community, and growth.`,
    images: [
      {
        url: "/images/hero/hero22.webp",
        width: 1920,
        height: 1280,
        alt: `${SITE.name} (${SITE.shortName})`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | ${SITE.shortName}`,
    description: `${SITE.name} (${SITE.shortName}) — a Bible-Believing, Life-Giving, Charismatic, Pentecostal church. Join our family in worship, community, and growth.`,
    images: ["/images/hero/hero22.webp"],
  },
  icons: {
    icon: "/images/hero/logo.png",
    apple: "/images/hero/logo.png",
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1419" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${cormorant.variable} ${inter.variable} ${quantico.variable}`}>
      <body className="font-sans antialiased text-ink">
        <div className="fixed-bg" aria-hidden="true" />
        <DesignModeProvider>
          <div className="relative flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">
              <Suspense fallback={null}>
                <PageTransition>{children}</PageTransition>
              </Suspense>
            </main>
            <SiteFooter />
          </div>
          <Toaster position="top-right" />
        </DesignModeProvider>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
