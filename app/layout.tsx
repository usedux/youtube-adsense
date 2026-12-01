import type { Metadata, Viewport } from "next";
// Fontes servidas pelo próprio app (sem depender do Google Fonts no build ou no navegador).
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/roboto-mono/400.css";
import "@fontsource/roboto-mono/500.css";
import "./globals.css";

// Base dos links absolutos (imagem de pré-visualização no WhatsApp, Slack etc.).
const SITE = process.env.URL_FORMULARIO || process.env.ADMIN_URL || "https://youtube-adsense.sejaanti.com.br";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Avaliação de Canal ANTI",
  description: "Dê acesso temporário de leitura ao seu canal no YouTube Studio para receber uma proposta da ANTI.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "ANTI",
    title: "Avaliação de Canal ANTI",
    description: "Dê acesso temporário de leitura ao seu canal no YouTube Studio para receber uma proposta da ANTI.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
