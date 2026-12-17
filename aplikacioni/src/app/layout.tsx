import type { Metadata } from "next";
import Pwa from "@/components/Pwa";
import NjoftimetProvider from "@/components/NjoftimetProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "RideShare · Udhëtimet për AAB",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.ico" },
  description: "Projekt universitar me udhëtime fiktive, kërkesa dhe përditësim automatik të gjendjes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sq">
      <body>
        <NjoftimetProvider>
          <Pwa />
          {children}
        </NjoftimetProvider>
      </body>
    </html>
  );
}
