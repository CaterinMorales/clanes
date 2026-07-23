// Ver .docs/errores_constantes/railway-backend-deploy-npm-ci-y-dist-main.md (Variante C):
// en algunos entornos de build, tsc emite require("./algo.ts") en vez de
// require("./algo.js") dentro del cliente de Prisma compilado. Node no puede
// cargar un .ts en runtime, así que este paso corrige la extensión después del build.
const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '..', 'dist', 'generated', 'prisma');

if (!fs.existsSync(targetDir)) {
  process.exit(0);
}

let fixedCount = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }
    if (!entry.name.endsWith('.js')) {
      continue;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    const fixed = content.replace(
      /(require\(["']\.{1,2}\/[^"']+)\.ts(["']\))/g,
      '$1.js$2',
    );
    if (fixed !== content) {
      fs.writeFileSync(fullPath, fixed);
      fixedCount += 1;
    }
  }
}

walk(targetDir);

if (fixedCount > 0) {
  console.log(
    `fix-prisma-dist-extensions: corregidas ${fixedCount} referencia(s) .ts -> .js en dist/generated/prisma`,
  );
}
