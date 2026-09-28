import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rohith Ejjaparapu | Account Management, Consulting & Product",
  description:
    "Rohith Ejjaparapu works across account management, consulting, and product, with manufacturing and aftermarket experience across aviation, aerospace and defense, automotive, discrete manufacturing, and energy. Based in Bengaluru, open to opportunities worldwide.",
  metadataBase: new URL("https://www.rohithejjaparapu.com"),
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Rohith Ejjaparapu | Account Management, Consulting & Product",
    description: "Business strategy, AI use cases, and customer delivery across manufacturing and aftermarket operations.",
    url: "https://www.rohithejjaparapu.com",
    siteName: "Rohith Ejjaparapu",
    type: "website",
  },
  icons: {
    icon: [{ url: "/rohith-re-icon.svg", type: "image/svg+xml" }],
    shortcut: "/rohith-re-icon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
