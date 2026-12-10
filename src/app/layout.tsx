import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./pov.css";

export const metadata: Metadata = {
  title: "Jelajah Ilmu — Game Adventure Edukasi SD",
  description: "Petualangan belajar Bahasa Inggris, Matematika, dan IPAS untuk siswa SD.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
