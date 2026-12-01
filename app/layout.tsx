import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Price Is Right: Time Machine",
  description:
    "Guess what everyday things like eggs, bread and gas cost in years gone by, using real average-price data from FRED.",
};

export const viewport: Viewport = {
  themeColor: "#2a1033",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh font-sans text-cream antialiased">{children}</body>
    </html>
  );
}
