import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AudioControls } from "@/components/ui";
import { AccountDialog } from "@/features/cuenta/AccountDialog";
import { LANGS, LOCALE } from "@/i18n";
import { LangProvider } from "@/i18n/client";
import { getI18n, getLang } from "@/i18n/server";
import { COVER } from "@/lib/cover";
import { WorldStage } from "@/world/WorldStage";
import "./globals.css";

// Con el eje óptico, en los títulos usa sola el dibujo "Display", más apretado.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-inter" });

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getI18n();
  const { name, description } = t.site;
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title: { default: name, template: `%s | ${name}` },
    description,
    openGraph: {
      siteName: name,
      title: name,
      description,
      type: "website",
      locale: LOCALE[lang].replace("-", "_"),
      images: COVER,
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#1d120c" };

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await getLang();
  return (
    <html lang={LOCALE[lang]} className={inter.variable}>
      <body className="antialiased">
        <LangProvider lang={lang}>
          <WorldStage />
          {children}
          <AudioControls />
          <AccountDialog />
        </LangProvider>
      </body>
    </html>
  );
}
