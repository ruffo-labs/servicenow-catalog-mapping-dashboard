/* Sobe o servidor de arquivos (../server/index.js, porta 8080) e o Vite (5173) juntos.
   Ctrl+C derruba os dois. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const web = resolve(aqui, '..');
const filhos = [
  spawn(process.execPath, ['server/index.js'], { cwd: resolve(web, '..'), stdio: 'inherit' }),
  spawn(process.execPath, [resolve(web, 'node_modules/vite/bin/vite.js')], { cwd: web, stdio: 'inherit' })
];

const sair = () => { filhos.forEach(f => f.kill()); process.exit(); };
process.on('SIGINT', sair);
process.on('SIGTERM', sair);
/* se um cair, o outro não fica órfão */
filhos.forEach(f => f.on('exit', code => { if (code) sair(); }));
