import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import "@/ui/tokens.css";
import { UiProvider } from "@/ui/UiProvider";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getServerLocale } from "@/i18n/translate";

export const metadata: Metadata = {
  title: {
    default: process.env.NODE_ENV === "production" ? "Bismut ModDB" : "Bismut ModDB — Konzept-Demo",
    template: process.env.NODE_ENV === "production" ? "%s · Bismut ModDB" : "%s · Bismut ModDB Demo",
  },
  description: "Bismut ModDB Konzept-Frontend mit echten, read-only Vintage Story ModDB-Einträgen und lokal simulierten Community-Funktionen.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/** Theme/Dichte/Area vor Paint setzen — verhindert Flackern (D-004, D-014). */
const themeScript = `(function(){try{var t=localStorage.getItem('bismut-moddb-demo/theme')||'system';var d=localStorage.getItem('bismut-moddb-demo/density')||'balanced';var r=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;var h=document.documentElement;h.dataset.theme=r;h.dataset.density=d;var p=location.pathname;h.dataset.area=p.indexOf('/workspace')===0?'workspace':p.indexOf('/studio')===0?'studio':p.indexOf('/admin')===0?'admin':'public';var l=localStorage.getItem('bismut-moddb-demo/locale');if(l)h.lang=l;}catch(e){}})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getServerLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Zum Inhalt springen
        </a>
        <UiProvider>
          <I18nProvider>{children}</I18nProvider>
        </UiProvider>
      </body>
    </html>
  );
}
