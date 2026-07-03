import { execSync } from 'child_process'
import { homedir } from 'os'
import { join } from 'path'

let cachedPath: string | null = null

function appendPathEntries(target: string[], seen: Set<string>, rawPath: string | undefined): void {
  if (!rawPath) return
  const separator = process.platform === 'win32' ? ';' : ':'
  for (const entry of rawPath.split(separator)) {
    const p = entry.trim()
    if (!p || seen.has(p)) continue
    seen.add(p)
    target.push(p)
  }
}

export function getCliPath(): string {
  if (cachedPath) return cachedPath

  const ordered: string[] = []
  const seen = new Set<string>()

  // Start from current process PATH.
  appendPathEntries(ordered, seen, process.env.PATH)

  if (process.platform === 'win32') {
    // Add common binary locations on Windows.
    appendPathEntries(ordered, seen, [
      join(homedir(), 'AppData', 'Roaming', 'npm'),
      join(homedir(), 'AppData', 'Local', 'fnm_multishells'),
      join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs'),
      join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'Programs', 'Python', 'Python312'),
      join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'Programs', 'Python', 'Python311'),
      process.env.SystemRoot ? join(process.env.SystemRoot, 'system32') : 'C:\\Windows\\system32',
      process.env.SystemRoot ? join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0') : 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0',
    ].join(';'))

    // Try to get full PATH from cmd or PowerShell
    const pathCommands = [
      'cmd /c "echo %PATH%"',
      'powershell -NoProfile -Command "[System.Environment]::GetEnvironmentVariable(\'PATH\', \'User\') + \';\' + [System.Environment]::GetEnvironmentVariable(\'PATH\', \'Machine\')"',
    ]

    for (const cmd of pathCommands) {
      try {
        const discovered = execSync(cmd, { encoding: 'utf-8', timeout: 5000 }).trim()
        appendPathEntries(ordered, seen, discovered)
      } catch {
        // Keep trying fallbacks.
      }
    }
  } else {
    // macOS/Linux: add common binary locations.
    appendPathEntries(ordered, seen, '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin')

    // Try interactive login shell first so nvm/asdf/etc. PATH hooks are loaded.
    const pathCommands = [
      '/bin/zsh -ilc "echo $PATH"',
      '/bin/zsh -lc "echo $PATH"',
      '/bin/bash -lc "echo $PATH"',
    ]

    for (const cmd of pathCommands) {
      try {
        const discovered = execSync(cmd, { encoding: 'utf-8', timeout: 3000 }).trim()
        appendPathEntries(ordered, seen, discovered)
      } catch {
        // Keep trying fallbacks.
      }
    }
  }

  const pathSeparator = process.platform === 'win32' ? ';' : ':'
  cachedPath = ordered.join(pathSeparator)
  return cachedPath
}

export function getCliEnv(extraEnv?: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ...extraEnv,
    PATH: getCliPath(),
  }
  delete env.CLAUDECODE
  return env
}

