import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  build: {
    // The paper photographs and cut-outs are large; inlining them as data URIs is
    // what made the original single file 6 MB. Always emit them as real files.
    assetsInlineLimit: 0,
    // The browsers Vite 5 built for. Vite 8's newer default lets the CSS minifier
    // write the phone breakpoint as `(width<=820px)`, which Safari before 16.4
    // ignores, so phones there would get the desktop layout.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
  },
});
