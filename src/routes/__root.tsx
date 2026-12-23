import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { GA4_ID, GoogleAnalytics } from "@/components/google-analytics";
import appCss from "../styles.css?url";

const APP_NAME = "Diarios y revistas";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      {
        name: "description",
        content:
          "Hemeroteca argentina: diarios y revistas de Internet Archive, para buscar una tapa o una palabra sin perderse en el catálogo.",
      },
      { name: "apple-mobile-web-app-title", content: APP_NAME },
      { name: "theme-color", content: "#1c1612" },
    ],
    scripts: [
      // Google Analytics 4 (loaded only on the production domain, not on localhost or the VM IP).
      {
        children:
          "(function(){var h=location.hostname;if(h!=='diariosyrevistas.com.ar'&&h!=='www.diariosyrevistas.com.ar')return;" +
          "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;" +
          "gtag('js',new Date());gtag('config','" +
          GA4_ID +
          "');var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=" +
          GA4_ID +
          "';s.dataset.ga4Src='1';document.head.appendChild(s);})();",
      },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
      { rel: "apple-touch-icon", href: "/icon-180.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://www.googletagmanager.com" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://archive.org" },
      { rel: "preconnect", href: "https://ahira.com.ar" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,560;0,9..144,700;1,9..144,560;1,9..144,680&family=Outfit:wght@400;500;600&display=swap",
      },
    ],
  }),
  component: () => (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <GoogleAnalytics />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
