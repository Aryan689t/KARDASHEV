import type { Metadata } from "next";
import { Instrument_Serif, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kardashev SK Academy | UPSC & State PCS",
    template: "%s | Kardashev SK Academy",
  },
  description:
    "Educational platform for UPSC CSE and State PCS aspirants — current affairs, study resources, video lectures, and practice.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Kardashev SK Academy",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen bg-kardashev-offwhite text-kardashev-black antialiased">
        {children}
      </body>
    </html>
  );
}
