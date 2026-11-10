import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { homeTitle, ogImage, siteDescription, siteUrl } from "@/lib/meta";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

// Small labels only, so it loads after the fonts the first screen needs.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  metadataBase: new URL(`${siteUrl}/`),
  title: {
    default: homeTitle,
    template: "%s · Helix Frame & Siding",
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Helix Frame & Siding (concept)",
    title: `${homeTitle} (concept)`,
    description: siteDescription,
    images: [ogImage],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <div aria-hidden className="scroll-meter" />
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <aside aria-label="Concept project notice" className="ink border-b border-border">
          <p className="shell py-2.5 text-sm leading-5 text-pretty">
            Concept project: a sample site built by 5280 Web Solutions. Helix Frame & Siding is not a real company.{" "}
            <a href="https://5280webs.com" className="font-medium whitespace-nowrap text-copper underline underline-offset-4 hover:text-foreground">
              See more at 5280webs.com
            </a>
          </p>
        </aside>
        <SiteHeader />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
