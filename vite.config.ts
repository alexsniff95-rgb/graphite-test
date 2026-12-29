import { createHash } from "node:crypto";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

// The dev server injects inline scripts (e.g. the React Refresh preamble) at the
// top of <head>. Move the CSP meta above them and allow exactly those scripts by
// hash; production builds keep `script-src 'self'`.
function devCspPlugin(): Plugin {
  const cspMeta = /\s*<meta\s+http-equiv="Content-Security-Policy"[^>]*>/;
  const inlineScript = /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
  return {
    name: "dev-csp",
    apply: "serve",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const meta = html.match(cspMeta)?.[0].trim();
        if (!meta) return html;
        const hashes = [...html.matchAll(inlineScript)].map(
          ([, body]) => ` 'sha256-${createHash("sha256").update(body).digest("base64")}'`,
        );
        const devMeta = meta.replace("script-src 'self'", `script-src 'self'${hashes.join("")}`);
        return html.replace(cspMeta, "").replace(/<head>/, `<head>\n    ${devMeta}`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), devCspPlugin()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: true,
  },
});
