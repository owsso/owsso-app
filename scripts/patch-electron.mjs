import fs from 'fs'
import { execSync } from 'child_process'
import path from 'path'

const plistPath = 'node_modules/electron/dist/Electron.app/Contents/Info.plist'
const iconSrc = 'build/icon.icns'
const iconDest = 'node_modules/electron/dist/Electron.app/Contents/Resources/electron.icns'

if (fs.existsSync(plistPath)) {
  try {
    execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName 'Owsso OS'" "${plistPath}"`)
    execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleName 'Owsso OS'" "${plistPath}"`)
    console.log('Patched Electron.app name for Owsso OS')
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    console.error('Failed to patch Electron.app plist:', errorMsg)
  }
}

if (fs.existsSync(iconSrc) && fs.existsSync(path.dirname(iconDest))) {
  try {
    fs.copyFileSync(iconSrc, iconDest)
    console.log('Patched Electron.app icon for Owsso OS')
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    console.error('Failed to patch Electron.app icon:', errorMsg)
  }
}
