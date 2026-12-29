import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Outfit } from "next/font/google";

import "./globals.css";
import { Providers } from "./providers";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({ variable: "--font-display-instrument", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "9ja Doorstep", template: "%s · 9ja Doorstep" },
  description: "Cash on delivery, last mile, Port Harcourt.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${instrumentSerif.variable} antialiased`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
