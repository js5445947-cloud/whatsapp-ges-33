const path = require('path');
const fs = require('fs');

const getBrowserPath = () => {
  const projectRoot = path.resolve(__dirname, '..');
  const isWindows = process.platform === 'win32';

  // Rutas locales a intentar
  const localPatterns = isWindows 
    ? [
        path.join(projectRoot, 'WhatsApp Gestor-win32-x64', 'chrome.exe'),
        path.join(projectRoot, 'WhatsApp Gestor-win32-x64', 'chromium.exe'),
        path.join(projectRoot, 'chrome-bin', 'chrome.exe'),
        path.join(projectRoot, 'browser', 'chrome.exe'),
      ]
    : [
        path.join(projectRoot, 'WhatsApp Gestor-linux-x64', 'chrome'),
        path.join(projectRoot, 'chrome-bin', 'chrome'),
      ];

  for (const browserPath of localPatterns) {
    if (fs.existsSync(browserPath)) {
      console.log(`✅ [browser-config] Chrome LOCAL encontrado:`);
      console.log(`   ${browserPath}`);
      return browserPath;
    }
  }

  // Búsqueda en caché Puppeteer
  const puppeteerPaths = isWindows
    ? [
        path.join(projectRoot, 'node_modules', 'puppeteer', '.local-chromium', 'win64-*', 'chrome.exe'),
        path.join(projectRoot, 'backend', 'node_modules', 'puppeteer', '.local-chromium', 'win64-*', 'chrome.exe'),
      ]
    : [];

  for (const pattern of puppeteerPaths) {
    const baseDir = pattern.split('*')[0];
    if (fs.existsSync(baseDir)) {
      const subdirs = fs.readdirSync(baseDir);
      for (const subdir of subdirs) {
        const chromePath = isWindows
          ? path.join(baseDir, subdir, 'chrome.exe')
          : path.join(baseDir, subdir, 'chrome');
        
        if (fs.existsSync(chromePath)) {
          console.log(`✅ [browser-config] Chrome CACHÉ Puppeteer:`);
          console.log(`   ${chromePath}`);
          return chromePath;
        }
      }
    }
  }

  // Búsqueda sistema
  const systemPaths = isWindows
    ? [
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.PROGRAMFILES || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['PROGRAMFILES(X86)'] || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      ]
    : [];

  for (const browserPath of systemPaths) {
    if (browserPath && fs.existsSync(browserPath)) {
      console.log(`⚠️  [browser-config] Chrome SISTEMA:`);
      console.log(`   ${browserPath}`);
      return browserPath;
    }
  }

  console.error('❌ [browser-config] Chrome NO encontrado');
  return null;
};

const getPuppeteerConfig = () => {
  const executablePath = getBrowserPath();
  
  if (!executablePath) {
    console.error('\n⚠️  ADVERTENCIA: Chrome no encontrado');
  }

  return {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
    executablePath: executablePath,
    timeout: 30000,
    defaultViewport: null,
  };
};

const getDiagnostics = () => {
  return {
    platform: process.platform,
    node_version: process.version,
    project_root: path.resolve(__dirname, '..'),
    chrome_found: !!getBrowserPath(),
    chrome_path: getBrowserPath(),
  };
};

module.exports = {
  getBrowserPath,
  getPuppeteerConfig,
  getDiagnostics,
};