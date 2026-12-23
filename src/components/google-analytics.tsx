import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

export const GA4_ID = "G-352KCR8DWH";

/** Hosts where GA4 should not record visits (dev server, previews on the VM by IP). */
function isTrackableHost(host: string): boolean {
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  if (host.endsWith(".nip.io")) return false;
  return true;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Loads GA4 in the browser (production hosts only). The first page_view is sent
 * by gtag('config'). TanStack Router navigates client-side without reloading,
 * so later route changes send their own page_view.
 */
export function GoogleAnalytics() {
  const router = useRouter();
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (!isTrackableHost(window.location.hostname)) return;

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
    }
    // The inline snippet in <head> already configured GA4 on production hosts.
    if (!document.querySelector("script[data-ga4-src]")) {
      window.gtag("js", new Date());
      window.gtag("config", GA4_ID);
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
      script.dataset.ga4Src = "1";
      document.head.appendChild(script);
    }

    let last = window.location.pathname + window.location.search;
    return router.subscribe("onResolved", () => {
      const current = window.location.pathname + window.location.search;
      if (current === last) return;
      last = current;
      window.gtag?.("event", "page_view", {
        page_location: window.location.href,
        page_path: current,
        page_title: document.title,
      });
    });
  }, [router]);
  return null;
}
