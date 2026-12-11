"use client";

import { useEffect } from "react";

/*
  Site-wide analytics, mounted once in the layout next to <GoogleAnalytics>.

  - phone_click: one delegated listener sends a GA4 event for every click on a
    tel: link, wherever it is on the page, so new call buttons are counted
    without touching them.
  - lead_src: on a visitor's first visit, remembers in localStorage where they
    came from (UTM tags, else the referring site, else "direct") and the page
    they landed on. It is never overwritten, so it keeps the first touch.
*/

type Gtag = (command: "event", name: string, params: Record<string, string>) => void;

export const LEAD_SRC_KEY = "lead_src";

export type LeadSource = {
  source: string;
  medium: string;
  campaign: string;
  landing_page: string;
};

function referrerHost(): string {
  try {
    const host = new URL(document.referrer).hostname;
    return host === window.location.hostname ? "" : host;
  } catch {
    return "";
  }
}

function saveLeadSource() {
  try {
    if (window.localStorage.getItem(LEAD_SRC_KEY)) return;
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source");
    const referrer = referrerHost();
    const lead: LeadSource = {
      source: utmSource || referrer || "direct",
      medium: params.get("utm_medium") || (utmSource ? "" : referrer ? "referral" : "none"),
      campaign: params.get("utm_campaign") || "",
      landing_page: window.location.pathname,
    };
    window.localStorage.setItem(LEAD_SRC_KEY, JSON.stringify(lead));
  } catch {
    // Storage blocked (private mode, disabled cookies): nothing to remember.
  }
}

export function SiteAnalytics() {
  useEffect(() => {
    saveLeadSource();

    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.('a[href^="tel:"]') as HTMLAnchorElement | null;
      if (!link) return;
      const gtag = (window as unknown as { gtag?: Gtag }).gtag;
      gtag?.("event", "phone_click", {
        link_url: link.href,
        page_path: window.location.pathname,
      });
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
