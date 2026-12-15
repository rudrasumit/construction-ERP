import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { api } from './backend/api.js'

export default defineConfig(({mode})=>{
  function attach(server) {
    server.middlewares.use(api(mode==="test"))
  }
  return {
    server:{proxy:{"/api/v1":"http://127.0.0.1:5000"},fs:{deny:[".env",".env.*","*.{crt,pem}","**/.git/**","**/.erp-data/**","**/*.sqlite*"]}},
    plugins:[react(),{name:"local-workspace",configureServer:attach,configurePreviewServer:attach}],
  }
})
