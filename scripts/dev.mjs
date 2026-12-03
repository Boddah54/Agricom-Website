import { spawn } from 'node:child_process';

function spawnNpmDev(workspaceDir) {
  const npmExecPath = process.env.npm_execpath;
  if (npmExecPath) {
    return spawn(process.execPath, [npmExecPath, '--prefix', workspaceDir, 'run', 'dev'], {
      stdio: 'inherit',
    });
  }
  return spawn(`npm --prefix ${workspaceDir} run dev`, {
    stdio: 'inherit',
    shell: true,
  });
}

const children = [spawnNpmDev('backend'), spawnNpmDev('frontend')];

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`Processo encerrado com código ${code}`);
    }
  });
}
