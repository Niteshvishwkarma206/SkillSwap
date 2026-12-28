import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const isWin = process.platform === 'win32'
const npmCmd = isWin ? 'npm.cmd' : 'npm'

const procs = [
  spawn(npmCmd, ['run', 'dev'], {
    cwd: path.join(root, 'server'),
    stdio: 'inherit',
    shell: isWin,
  }),
  spawn(npmCmd, ['run', 'dev'], {
    cwd: path.join(root, 'client'),
    stdio: 'inherit',
    shell: isWin,
  }),
]

const shutdown = () => {
  for (const p of procs) {
    if (!p.killed) {
      p.kill('SIGTERM')
    }
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
