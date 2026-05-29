
try {
  const sqlite = require('node:sqlite')
  console.log('node:sqlite', typeof sqlite)
} catch (e) {
  console.log('node:sqlite unavailable', e.message)
}
console.log('version', process.version, 'abi', process.versions.modules)
