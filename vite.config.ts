import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { fileURLToPath, URL } from 'node:url'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'

  return {
    plugins: [
      vue(),
      AutoImport({
        imports: ['vue', 'vue-router', 'pinia'],
        dts: 'src/auto-imports.d.ts',
        eslintrc: { enabled: true },
      }),
      Components({
        resolvers: [ElementPlusResolver()],
        dts: 'src/components.d.ts',
        dirs: ['src/components'],
      }),
      electron([
        {
          // Main process
          entry: 'electron/main.ts',
          onstart: (options) => {
            // Start Electron app when Vite dev server is ready
            options.startup?.()
          },
          vite: {
            build: {
              sourcemap: isDev,
              minify: !isDev,
              outDir: 'dist-electron/main',
              rollupOptions: {
                external: ['electron', 'better-sqlite3', 'bcrypt', 'escpos', 'escpos-usb'],
              },
            },
          },
        },
        {
          // Preload script (must be CommonJS because Electron loads it with require)
          entry: 'electron/preload.ts',
          onstart: (options) => {
            // Reload renderer when preload changes
            options.reload()
          },
          vite: {
            build: {
              sourcemap: isDev,
              minify: !isDev,
              outDir: 'dist-electron/preload',
              emptyOutDir: true,
              lib: {
                entry: 'electron/preload.ts',
                formats: ['cjs'],
                fileName: (format) => `preload.${format === 'cjs' ? 'cjs' : 'mjs'}`,
              },
              rollupOptions: {
                external: ['electron'],
              },
            },
          },
        },
      ]),
      renderer(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: isDev,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            'element-plus': ['element-plus'],
            'echarts': ['echarts', 'vue-echarts'],
          },
        },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/styles/element-overrides.scss" as *;`,
        },
      },
    },
    optimizeDeps: {
      include: ['element-plus', 'vue-echarts', 'echarts', 'dayjs'],
    },
  }
})
