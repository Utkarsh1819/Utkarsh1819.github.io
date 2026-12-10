import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { compression, defineAlgorithm } from 'vite-plugin-compression2'
import { visualizer } from 'rollup-plugin-visualizer'

// `npm run analyze` (= vite build --mode analyze) writes dist/stats.html and dist/stats.txt
export default defineConfig(({ mode }) => {
  const analyze = mode === 'analyze'
  return {
  plugins: [
    react(),
    tailwindcss(),
    // pre-compressed .gz and .br files next to every asset (served by Netlify/Vercel/nginx when configured)
    compression({
      algorithms: [defineAlgorithm('gzip', { level: 9 }), defineAlgorithm('brotliCompress')],
      threshold: 1024,
      exclude: [/\.(png|jpe?g|webp|avif|woff2|mp3)$/],
    }),
    analyze && visualizer({ filename: 'dist/stats.html', gzipSize: true, brotliSize: true, template: 'treemap' }),
    analyze && visualizer({ filename: 'dist/stats.txt', gzipSize: true, template: 'list' }),
  ].filter(Boolean),
  build: {
    target: 'es2020',
    minify: true,
    cssMinify: true,
    // vendor-three (~1.15 MB raw / 308 KB gz) is the only chunk over 1 MB and it loads after first paint
    chunkSizeWarningLimit: 1200,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      output: {
        // separate, long-cacheable vendor chunks; three.js is only ever loaded lazily
        codeSplitting: {
          // a group must not swallow its dependencies (else React + gsap land inside vendor-three and three loads eagerly)
          includeDependenciesRecursively: false,
          groups: [
            { name: 'vendor-three', test: /node_modules[\\/](three|@react-three|three-stdlib|postprocessing|maath|troika|@monogrid|camera-controls|detect-gpu|zustand|suspend-react|its-fine|tunnel-rat|react-use-measure|meshline|stats-gl|hls\.js|@use-gesture)/, priority: 30 },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20 },
            { name: 'vendor-gsap', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
}
})
