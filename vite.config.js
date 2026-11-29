import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { localizationPlugin } from './scripts/localize-jsx.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The local switch is deliberately ignored by production builds. A separate
  // production variable must be explicitly set to false to disable Turnstile.
  const turnstileEnabled = mode === 'production'
    ? env.TURNSTILE_PRODUCTION_ENABLED !== 'false'
    : env.TURNSTILE_ENABLED !== 'false';
  return {
    define: {
      __AAI_TURNSTILE_ENABLED__: JSON.stringify(turnstileEnabled),
    },
    plugins: [localizationPlugin(), react(), {name:'isolated-layout-fixture',configureServer(server){server.middlewares.use((request,response,next)=>{const url=new URL(request.url,'http://localhost');if(url.searchParams.get('mobileFixture')==='1'){url.searchParams.set('route',url.pathname);request.url='/scripts/mobile-fixture.html'+url.search;}next();});}}],
    build: {
      rollupOptions: {
        output: {
          // Keep shared dependencies in Rollup's automatic chunks instead of
          // pulling them into one vendor group and creating cross-chunk cycles.
          onlyExplicitManualChunks: true,
          manualChunks(id) {
            if (!id.includes('/node_modules/')) return;
            if (id.includes('/@supabase/')) return 'cloud-client';
            if (/\/(recharts|recharts-scale|d3-[^/]+|victory-vendor)\//.test(id)) return 'charts';
            if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime';
          },
        },
      },
    },
  };
});
