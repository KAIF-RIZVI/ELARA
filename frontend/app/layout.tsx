import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Providers } from "@/components/providers";

const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "OPENELARA",
  description: "The intelligent operating system for software teams.",
  icons: {
    icon: [
      { url: "/logo-tab.png?v=black-1", sizes: "64x64", type: "image/png" },
      { url: "/favicon-32.png?v=black-1", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png?v=black-1", sizes: "16x16", type: "image/png" },
      { url: "/favicon-48.png?v=black-1", sizes: "48x48", type: "image/png" },
      { url: "/icon.png?v=black-1", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=black-1",
    apple: "/apple-touch-icon.png?v=black-1",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-background text-foreground`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} forcedTheme="dark">
          <Providers>
            {children}
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
