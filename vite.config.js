import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: { newtab: 'newtab.html', background: 'src/background.js' },
      output: { entryFileNames: '[name].js' }, // manifest needs a fixed background.js name
    },
  },
});
