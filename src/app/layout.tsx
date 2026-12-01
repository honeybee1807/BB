// The outermost frame of every page: fonts, language, default search details and the page body.

import type { Metadata } from "next";
import { Baskervville, Inter, Montserrat, Playfair_Display } from "next/font/google";
import { publicEnv } from "@/lib/env";
import { SHARE_IMAGE } from "@/lib/seo";
import "./globals.css";

// The admin's fonts: Inter for text, Playfair Display for headings.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const heading = Playfair_Display({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// The public site's fonts. The admin keeps Inter and Playfair.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

const baskerville = Baskervville({
  variable: "--font-baskerville",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

// Defaults for every page; each page adds its own title and description.
export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: "Bargain Breaks",
    template: "%s | Bargain Breaks",
  },
  openGraph: { siteName: "Bargain Breaks", locale: "en_ZA", images: [SHARE_IMAGE] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-ZA"
      className={`${inter.variable} ${heading.variable} ${montserrat.variable} ${baskerville.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
