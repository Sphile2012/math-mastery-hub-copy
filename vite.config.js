import base44Plugin from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  plugins: [
    base44Plugin({
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true',
      hmrNotifier: true,
      navigationNotifier: true,
      analyticsTracker: true,
      visualEditAgent: true,
    }),
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Split large vendor libs into separate chunks for better caching
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            // React core
            if (id.includes('react-dom') || id.includes('react/')) return 'react-vendor';
            // Router
            if (id.includes('react-router')) return 'router';
            // TanStack Query
            if (id.includes('@tanstack')) return 'query';
            // Framer Motion
            if (id.includes('framer-motion')) return 'motion';
            // Recharts + D3
            if (id.includes('recharts') || id.includes('d3-')) return 'charts';
            // Radix UI
            if (id.includes('@radix-ui')) return 'radix';
            // Date utilities
            if (id.includes('date-fns') || id.includes('moment')) return 'dates';
            // Everything else from node_modules
            return 'vendor';
          }
        },
      },
    },
    // Use terser for smaller production bundles
    minify: 'esbuild',
    sourcemap: false,
    // Enable CSS code splitting
    cssCodeSplit: true,
  },
  // Optimize dependency pre-bundling
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'framer-motion',
      'lucide-react',
      'date-fns',
      'clsx',
      'tailwind-merge',
    ],
  },
});
