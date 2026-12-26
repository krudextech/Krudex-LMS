import type { Metadata } from "next";
import { Geist_Mono, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/toast";
import { env } from "@/lib/env";
import { RINGS_SEEN_KEY } from "@/lib/first-view";
import { THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

// Brand fonts, as on krudex.in: Outfit for headings and the wordmark, Plus Jakarta Sans for text.
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "Krudex — learn, build, grow", template: "%s · Krudex" },
  description: "Free, well-made courses in data, design, web development, product and writing.",
  openGraph: { siteName: "Krudex", type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
};

// Applies an explicit theme choice before first paint. Done client-side so the root layout stays static
// (reading cookies here would make every route dynamic under cacheComponents). No cookie = follow the OS.
const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark)/);if(m)document.documentElement.dataset.theme=m[1]}catch(e){}try{if(localStorage.getItem("${RINGS_SEEN_KEY}"))document.documentElement.dataset.ringsSeen=""}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The theme script may set data-theme before React hydrates.
      suppressHydrationWarning
      className={`${outfit.variable} ${jakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
