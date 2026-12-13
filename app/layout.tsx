import type { Metadata } from "next";
import { fontSans, fontDisplay } from "@/lib/fonts";
import { siteConfig } from "@/lib/constants";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PublicOnly } from "@/components/layout/public-only";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "Tekenatei Franklyn",
    "The Digital Leader",
    "Lead Product Manager",
    "Technical Product Manager",
    "Full Stack Software Engineer",
    "Business Development",
    "Procurement and Operations",
    "Hospitality SaaS",
    "Lagos",
    "Bayelsa",
  ],
  authors: [{ name: siteConfig.creator }],
  creator: siteConfig.creator,
  // Share image and favicon come from app/opengraph-image.tsx and app/icon.tsx.
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: siteConfig.title,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  metadataBase: new URL(siteConfig.url),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontSans.variable} ${fontDisplay.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <div className="relative flex min-h-screen flex-col">
            <PublicOnly>
              <Navbar />
            </PublicOnly>
            <main id="content" className="flex-1">
              {children}
            </main>
            <PublicOnly>
              <Footer />
            </PublicOnly>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
