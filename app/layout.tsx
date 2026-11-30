import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Guru Gobind Singh Indraprastha University | GGSIPU",
  description: "Explore Guru Gobind Singh Indraprastha University — academic programmes, schools and centres, research, admissions, university news and events.",
  applicationName: "GGSIPU",
  keywords: ["GGSIPU","Guru Gobind Singh Indraprastha University","Delhi University","academics","admissions"],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
