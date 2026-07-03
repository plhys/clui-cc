const { execSync } = require('child_process')
const { existsSync } = require('fs')
const { homedir } = require('os')
const { join } = require('path')

const isWin = process.platform === 'win32'

console.log('=== Clui CC Doctor ===')
console.log(`Platform: ${process.platform} ${process.arch}`)
console.log(`Node.js: ${process.version}`)
console.log(`Home: ${homedir()}`)
console.log()

console.log('--- Dependencies ---')
console.log(`npm: ${execSync('npm --version', { encoding: 'utf-8' }).trim()}`)

try {
  const nodeVer = execSync('node --version', { encoding: 'utf-8' }).trim()
  console.log(`Node.js: ${nodeVer}`)
} catch { console.log('Node.js: NOT FOUND') }

try {
  const claudeVer = execSync('claude -v', { encoding: 'utf-8', timeout: 5000 }).trim()
  console.log(`Claude CLI: ${claudeVer}`)
} catch { console.log('Claude CLI: NOT FOUND') }

try {
  const python = isWin ? 'python' : 'python3'
  const pyVer = execSync(`${python} --version`, { encoding: 'utf-8' }).trim()
  console.log(`Python: ${pyVer}`)
} catch { console.log('Python: NOT FOUND') }

console.log()
console.log('--- Files ---')
const nodeModules = join(__dirname, '..', 'node_modules')
console.log(`node_modules: ${existsSync(nodeModules) ? 'Exists' : 'MISSING'}`)
const dist = join(__dirname, '..', 'dist')
console.log(`dist/: ${existsSync(dist) ? 'Exists' : 'Not built yet'}`)

console.log()
console.log('Doctor complete.')