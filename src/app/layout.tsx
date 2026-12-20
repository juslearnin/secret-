import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit, DM_Mono, Bagel_Fat_One } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const chunk = Bagel_Fat_One({
  variable: "--font-chunk",
  subsets: ["latin"],
  weight: "400",
});

const dmMono = DM_Mono({
  variable: "--font-ui-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Secret Santa, Sorted",
  description: "Bring your favourite people together for a thoughtful Secret Santa exchange.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} ${dmMono.variable} ${chunk.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
