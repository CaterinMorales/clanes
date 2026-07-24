const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, '..', 'frontend', 'dist');
const destination = path.join(__dirname, '..', 'backend', 'dist', 'public');

if (!fs.existsSync(source)) {
  console.error(
    `No se encontró ${source}. Corré "npm run build" en frontend/ antes de este script.`,
  );
  process.exit(1);
}

fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });
console.log(`Copiado ${source} -> ${destination}`);
