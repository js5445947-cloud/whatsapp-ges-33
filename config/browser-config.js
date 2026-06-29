const path = require('path');
const fs = require('fs');

const getBrowserPath = () => {
  const projectRoot = path.resolve(__dirname, '..');
  const isWindows = process.platform === 'win32';

  // ── 1. Chrome LOCAL junto al proyecto (distribución empaquetada) ──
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

  for (const p of localPatterns) {
    if (fs.existsSync(p)) {
      console.log(`✅ [browser-config] Chrome LOCAL encontrado: ${p}`);
      return p;
    }
  }

  // ── 2. Caché de Puppeteer (descarga automática previa) ──
  if (isWindows) {
    const puppeteerBases = [
      path.join(projectRoot, 'node_modules', 'puppeteer', '.local-chromium'),
      path.join(projectRoot, 'backend', 'node_modules', 'puppeteer', '.local-chromium'),
    ];
    for (const base of puppeteerBases) {
      if (fs.existsSync(base)) {
        for (const subdir of fs.readdirSync(base)) {
          const candidate = path.join(base, subdir, 'chrome-win', 'chrome.exe');
          if (fs.existsSync(candidate)) {
            console.log(`✅ [browser-config] Chrome CACHÉ Puppeteer: ${candidate}`);
            return candidate;
          }
        }
      }
    }
  }

  // ── 3. Chrome / Edge instalado en el sistema Windows ──
  // Cubre instalación de administrador (Program Files) y de usuario (LOCALAPPDATA)
  if (isWindows) {
    const pf   = process.env.PROGRAMFILES        || 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA        || '';

    const systemPaths = [
      // Chrome — instalación de administrador
      path.join(pf,   'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      // Chrome — instalación de usuario (la más común en PCs corporativas)
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      // Edge (viene preinstalado en Windows 10/11 — siempre presente)
      path.join(pf,   'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      // Brave (por si alguien lo tiene)
      path.join(pf,   'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      path.join(local, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
    ];

    for (const p of systemPaths) {
      if (p && fs.existsSync(p)) {
        console.log(`⚠️  [browser-config] Usando navegador del sistema: ${p}`);
        return p;
      }
    }
  }

  console.error('❌ [browser-config] No se encontró Chrome, Edge ni Brave.');
  console.error('   Instala Google Chrome en esta PC y vuelve a intentarlo.');
  return null;
};

const getPuppeteerConfig = () => {
  const executablePath = getBrowserPath();

  if (!executablePath) {
    console.error('\n⚠️  ADVERTENCIA: Ningún navegador compatible encontrado.');
    console.error('   Descarga Chrome: https://www.google.com/chrome\n');
  }

  return {
    headless: true,
    executablePath: executablePath || undefined, // undefined = Puppeteer intenta solo
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
    timeout: 30000,
    defaultViewport: null,
  };
};

const getDiagnostics = () => {
  const chromePath = getBrowserPath();
  return {
    platform: process.platform,
    node_version: process.version,
    project_root: path.resolve(__dirname, '..'),
    chrome_found: !!chromePath,
    chrome_path: chromePath,
  };
};

module.exports = { getBrowserPath, getPuppeteerConfig, getDiagnostics };