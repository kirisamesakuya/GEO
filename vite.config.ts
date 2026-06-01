import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import laravel from 'laravel-vite-plugin'

/** 默认独立前端（index.html + :5173）；Laravel/Inertia 构建用 --mode laravel */
export default defineConfig(({ mode }) => {
  const laravelMode = mode === 'laravel'

  return {
    plugins: laravelMode
      ? [
          laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
          }),
          react(),
        ]
      : [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
      },
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3100',
          changeOrigin: true,
        },
      },
    },
    build: laravelMode
      ? undefined
      : {
          outDir: 'dist',
          emptyOutDir: true,
        },
  }
})
