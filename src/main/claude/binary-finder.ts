import { execSync } from 'child_process'
import { homedir } from 'os'
import { join } from 'path'
import { existsSync } from 'fs'
import { getCliEnv } from '../cli-env'

export function findClaudeBinary(): string {
  if (process.platform === 'win32') {
    return findClaudeBinaryWin32()
  }
  return findClaudeBinaryUnix()
}

function findClaudeBinaryWin32(): string {
  const candidates = [
    join(homedir(), 'AppData', 'Roaming', 'npm', 'claude.cmd'),
    join(homedir(), 'AppData', 'Roaming', 'npm', 'claude'),
    join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs', 'claude.cmd'),
    join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs', 'claude'),
  ]

  for (const c of candidates) {
    if (existsSync(c)) return c
  }

  try {
    const result = execSync('where claude', { encoding: 'utf-8', timeout: 5000, env: getCliEnv() }).trim()
    const lines = result.split('\n').map((l) => l.trim()).filter(Boolean)
    for (const line of lines) {
      if (line.endsWith('.cmd') || line.endsWith('.bat') || line.endsWith('.exe')) {
        return line
      }
    }
    if (lines.length > 0) return lines[0]
  } catch {}

  try {
    const result = execSync('powershell -NoProfile -Command "Get-Command claude -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source"', {
      encoding: 'utf-8', timeout: 5000, env: getCliEnv(),
    }).trim()
    if (result) return result
  } catch {}

  return 'claude'
}

function findClaudeBinaryUnix(): string {
  const candidates = [
    '/usr/local/bin/claude',
    '/opt/homebrew/bin/claude',
    join(homedir(), '.npm-global/bin/claude'),
  ]

  for (const c of candidates) {
    try {
      execSync(`test -x "${c}"`, { stdio: 'ignore' })
      return c
    } catch {}
  }

  try {
    return execSync('/bin/zsh -ilc "whence -p claude"', { encoding: 'utf-8', env: getCliEnv() }).trim()
  } catch {}

  try {
    return execSync('/bin/bash -lc "which claude"', { encoding: 'utf-8', env: getCliEnv() }).trim()
  } catch {}

  return 'claude'
}