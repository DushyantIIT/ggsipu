import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GGSIPU | University Portal",
  description: "The unified digital gateway for Guru Gobind Singh Indraprastha University."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}