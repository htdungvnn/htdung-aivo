import type { MetadataRoute } from "next";

import { AIVO_WEB_URL } from "@aivo/navigation";

/**
 * The rules of the crawlers.
 *
 * The signed-in area holds the data of a user and renders nothing without a
 * session, so it is kept out of the index. The public pages stay open.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/home",
        "/plan",
        "/coach",
        "/meals",
        "/progress",
        "/profile",
        "/onboarding",
        "/verify",
        "/api/",
      ],
    },
    sitemap: new URL("/sitemap.xml", AIVO_WEB_URL).toString(),
  };
}
