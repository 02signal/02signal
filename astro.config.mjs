import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://02signal.ai",
  // / renders the exact /et/ page with canonical /et/.
  integrations: [sitemap({ filter: page => new URL(page).pathname !== "/" })],
  output: "static"
});
