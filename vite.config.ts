import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];
const SHORT_MAP: Record<string, string> = {
  jan: 'january', feb: 'february', mar: 'march', apr: 'april',
  may: 'may', jun: 'june', jul: 'july', aug: 'august',
  sep: 'september', sept: 'september', oct: 'october',
  nov: 'november', dec: 'december',
  '01': 'january', '1': 'january',
  '02': 'february', '2': 'february',
  '03': 'march', '3': 'march',
  '04': 'april', '4': 'april',
  '05': 'may', '5': 'may',
  '06': 'june', '6': 'june',
  '07': 'july', '7': 'july',
  '08': 'august', '8': 'august',
  '09': 'september', '9': 'september',
  '10': 'october', '11': 'november', '12': 'december',
};
const EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);

function scanPhotos(rootDir: string): Record<string, string> {
  const photosDir = path.resolve(rootDir, 'public', 'photos');
  const found: Record<string, string> = {};
  if (!fs.existsSync(photosDir)) return found;
  const files = fs.readdirSync(photosDir);
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!EXTS.has(ext)) continue;
    const base = path.basename(file, ext).toLowerCase().trim();
    const cleaned = base.replace(/[^a-z0-9]/g, '');
    let monthKey: string | null = null;
    if (MONTHS.includes(cleaned)) {
      monthKey = cleaned;
    } else if (SHORT_MAP[cleaned]) {
      monthKey = SHORT_MAP[cleaned];
    } else {
      for (const m of MONTHS) {
        if (cleaned.startsWith(m)) {
          monthKey = m;
          break;
        }
      }
    }
    if (monthKey && !found[monthKey]) {
      found[monthKey] = `/photos/${encodeURIComponent(file)}`;
    }
  }
  return found;
}

function monthPhotosPlugin(): Plugin {
  const virtualId = 'virtual:month-photos';
  const resolvedVirtualId = '\0' + virtualId;
  let rootDir = process.cwd();

  const writeManifest = () => {
    const photosDir = path.resolve(rootDir, 'public', 'photos');
    if (!fs.existsSync(photosDir)) {
      fs.mkdirSync(photosDir, { recursive: true });
    }
    const map = scanPhotos(rootDir);
    const manifestPath = path.join(photosDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(map, null, 2) + '\n', 'utf-8');
  };

  return {
    name: 'month-photos-scanner',
    configResolved(config) {
      rootDir = config.root;
    },
    buildStart() {
      writeManifest();
    },
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId;
    },
    load(id) {
      if (id === resolvedVirtualId) {
        const map = scanPhotos(rootDir);
        return `export const MONTH_PHOTOS = ${JSON.stringify(map)};\n`;
      }
    },
    configureServer(server) {
      const photosDir = path.resolve(rootDir, 'public', 'photos');
      if (!fs.existsSync(photosDir)) {
        fs.mkdirSync(photosDir, { recursive: true });
      }
      writeManifest();
      server.watcher.add(photosDir);
      const reload = (file: string) => {
        if (path.resolve(file).startsWith(photosDir) && !file.endsWith('manifest.json')) {
          writeManifest();
          const mod = server.moduleGraph.getModuleById(resolvedVirtualId);
          if (mod) server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
      server.watcher.on('change', reload);
    },
  };
}

export default defineConfig({
  plugins: [react(), monthPhotosPlugin()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
  server: {
    port: 5173,
    host: true,
  },
});
