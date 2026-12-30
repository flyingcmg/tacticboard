import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages처럼 하위 경로(/저장소이름/)에 올릴 때는 VITE_BASE로 지정한다.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  server: { host: true },
});
