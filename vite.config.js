import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 서비스워커가 미리 받아 둘 파일 목록을 빌드할 때 함께 만든다.
const assetList = {
  name: 'asset-list',
  generateBundle(_, bundle) { this.emitFile({ type: 'asset', fileName: 'asset-list.json', source: JSON.stringify(Object.keys(bundle).filter(p => p.startsWith('assets/') && !p.endsWith('.map')).map(p => '/' + p)) }) },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), assetList],
})
