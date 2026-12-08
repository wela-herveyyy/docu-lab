/* eslint-disable @next/next/no-css-tags -- This vendor stylesheet must bypass Turbopack parsing. */
import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DocuLab",
  description:
    "A focused collaborative document workspace for native DOCX editing.",
  appleWebApp: {
    capable: true,
    title: "DocuLab",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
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
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="stylesheet" href="/docx-editor.css" />
      </head>
      <body className="flex min-h-full flex-col font-(family-name:--font-plus-jakarta)">
        {children}
      </body>
    </html>
  );
}
