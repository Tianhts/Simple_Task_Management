import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moonlay TaskFlow",
  description: "Kelola tugas tim, pantau progres, dan lihat tenggat di Moonlay TaskFlow.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
