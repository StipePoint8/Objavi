import { existsSync } from 'node:fs';
import { sites } from '@openai/sites-vite-plugin';
import tailwindcss from '@tailwindcss/postcss';
import vinext from 'vinext';
import { defineConfig } from 'vite';

export default defineConfig(async ({ command }) => {
  process.env.WRANGLER_WRITE_LOGS ??= 'false';
  process.env.WRANGLER_SEND_METRICS ??= 'false';
  process.env.WRANGLER_LOG_PATH ??= '.wrangler/logs';
  process.env.MINIFLARE_REGISTRY_PATH ??= '.wrangler/registry';

  const { cloudflare } = await import('@cloudflare/vite-plugin');
  const packageForSites = existsSync('.openai/hosting.json');

  return {
    css: { postcss: { plugins: [tailwindcss()] } },
    server: {
      host: 'localhost',
      port: 3000,
      strictPort: true,
      watch:
        process.env.CODEX_SANDBOX === 'seatbelt'
          ? { usePolling: true }
          : undefined,
    },
    plugins: [
      vinext(),
      ...(command === 'serve' || packageForSites ? [sites()] : []),
      cloudflare({
        viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] },
        configPath: './wrangler.jsonc',
      }),
    ],
  };
});
