import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { modules } from './src/modules.ts'

export default defineConfig({
  build: { outDir: 'docs' },
  plugins: [
    react(),
    {
      name: 'github-pages-entry-points',
      async writeBundle({ dir }) {
        if (!dir) throw new Error('Missing build output directory.')
        const shell = await readFile(join(dir, 'index.html'), 'utf8')
        for (const page of modules) {
          const folder =
            page.id === 'Overview' ? dir : join(dir, page.id.toLowerCase())
          await mkdir(folder, { recursive: true })
          await writeFile(
            join(folder, 'index.html'),
            shell.replace(
              '<title>Cyborg Project Intelligence</title>',
              '<title>' + page.title + ' · Cyborg Project Intelligence</title>',
            ),
          )
        }
        await writeFile(join(dir, '.nojekyll'), '')
      },
    },
  ],
})
