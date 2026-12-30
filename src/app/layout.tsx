import type { Metadata, Viewport } from "next";
import { AgentProvider } from "@/context/AgentContext";
import { CanalProvider } from "@/context/CanalContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "RGM_NET // Agent OS",
  description:
    "Terminal Cyberdeck de RPG de mesa Cyberpunk — Região Metropolitana de Porto Alegre",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RGM_NET",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AgentProvider>
          <CanalProvider>
            <div className="hud-bitmap-gradient" aria-hidden="true" />
            <div className="hud-atmosphere" aria-hidden="true" />
            {children}
          </CanalProvider>
        </AgentProvider>
      </body>
    </html>
  );
}
