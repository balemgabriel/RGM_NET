import type { Metadata, Viewport } from "next";
import { AgentProvider } from "@/context/AgentContext";
import { CanalProvider } from "@/context/CanalContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "RM_NET // Agent OS",
  description:
    "Terminal Cyberdeck de RPG de mesa Cyberpunk — Região Metropolitana de Porto Alegre",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RM_NET",
  },
  icons: {
    icon: [
      { url: "/icons/chimarrao.gif", type: "image/gif" },
      { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AgentProvider>
          <CanalProvider>{children}</CanalProvider>
        </AgentProvider>
      </body>
    </html>
  );
}
