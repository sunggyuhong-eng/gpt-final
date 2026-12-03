import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

function copyRuntimeData() {
  return {
    name: 'copy-runtime-data',
    closeBundle() {
      const root = import.meta.dirname
      const files:Record<string,unknown> = {}
      const read = (path:string) => JSON.parse(readFileSync(resolve(root,path),'utf8'))
      const required = ['latest.json','history-summary.json','category-history.json','collection-status.json','company-groups.json']
      for (const name of required) files[`data/${name}`] = read(`data/${name}`)
      if (existsSync(resolve(root,'data/talent-history.json'))) files['data/talent-history.json'] = read('data/talent-history.json')
      const history = read('data/category-history.json')
      for (const item of history.periods) files[`data/snapshots/${item.period}.json`] = read(`data/snapshots/${item.period}.json`)
      for (const name of readdirSync(resolve(root,'data/reports')).filter(name=>name.endsWith('.json'))) files[`data/reports/${name}`] = read(`data/reports/${name}`)
      if (!files['data/reports/archive.json']) files['data/reports/archive.json'] = {reports:[]}
      const downloads:Record<string,string> = {}
      for (const name of readdirSync(resolve(root,'reports')).filter(name=>/\.(pdf|md)$/.test(name))) {
        downloads[`reports/${name}`] = `report-${name}`
        cpSync(resolve(root,'reports',name),resolve(root,'dist',`report-${name}`))
      }
      writeFileSync(resolve(root,'dist/gamejob-data.json'),JSON.stringify({version:1,files,downloads}))
      for (const name of ['data', 'reports']) {
        const source = resolve(import.meta.dirname, name)
        if (existsSync(source)) cpSync(source, resolve(import.meta.dirname, 'dist', name), { recursive: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), copyRuntimeData()],
  base: './',
  build: { outDir: 'dist' }
})
