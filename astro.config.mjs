// @ts-check
import { defineConfig, sharpImageService } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://ahmedabdelrahman117.github.io',
  base: '/AA-Portfolio/',

  // PERF: Sharp-powered image processing for local & remote optimized images
  image: {
    service: sharpImageService(),
    domains: ['res.cloudinary.com'],
  },

  // PERF: Minify HTML output — removes whitespace, comments, collapses attributes
  compressHTML: true,

  build: {
    // PERF: Let Astro decide whether to inline small stylesheets (critical CSS)
    inlineStylesheets: 'auto',
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      // PERF: Enable CSS code splitting for smaller initial payloads
      cssCodeSplit: true,
    },
  },

  integrations: [react()],
});