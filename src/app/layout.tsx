import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/shell/Providers";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://structuraflow-one.vercel.app"),
  twitter: { card: "summary_large_image" },
  title: { default: "StructuraFlow: data structures you can touch", template: "%s · StructuraFlow" },
  description:
    "Open-source, in-browser lab to master data structures with time-travel flow diagrams, live code tracing, a real cost meter and challenges. English & French.",
  openGraph: {
    type: "website",
    title: "StructuraFlow",
    description: "Stop reading about data structures. Start playing with them.",
    images: [{ url: "/og/home.png", width: 1200, height: 630, alt: "StructuraFlow" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

// Applies the saved theme & language before first paint (no flash of the wrong theme).
const bootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("structuraflow:prefs")||"{}").state||{};var d=document.documentElement;if(p.theme!=="light")d.classList.add("dark");var l=p.locale||(navigator.language||"").slice(0,2);d.lang=l==="fr"?"fr":"en";}catch(e){document.documentElement.classList.add("dark")}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className={`${sans.variable} ${mono.variable} min-h-dvh`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
