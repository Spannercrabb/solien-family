import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Contributions · Solien Besena admin",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags -- plain shared stylesheet, no CSS pipeline needed */}
        <link rel="stylesheet" href="/css/admin.css" precedence="default" />
      </head>
      <body className="admin">{children}</body>
    </html>
  );
}
