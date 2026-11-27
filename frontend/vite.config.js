import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

// Tự động dọn sạch các file build cũ trong ../public/assets trước mỗi lần build
// mà vẫn giữ nguyên các thư mục tĩnh khác trong ../public (images, img_guide, manifest...)
const cleanPublicAssetsPlugin = () => ({
  name: 'clean-public-assets',
  buildStart() {
    const assetsDir = path.resolve(__dirname, '../public/assets')
    if (fs.existsSync(assetsDir)) {
      fs.rmSync(assetsDir, { recursive: true, force: true })
    }
  }
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cleanPublicAssetsPlugin()],
  build: {
    outDir: path.resolve(__dirname, '../public'),
    emptyOutDir: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
})
