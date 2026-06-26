const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow;
let backendProcess;
let frontendProcess;

// Detectar si está empaquetado (built como .exe)
const isPackaged = app.isPackaged;

console.log('📦 isPackaged:', isPackaged);

// ============ OBTENER RUTA DE NODE ============
const getNodeExePath = () => {
  if (isPackaged) {
    // En producción: usar node que viene con Electron
    return process.execPath;
  } else {
    // En desarrollo: usar node del sistema
    return process.execPath;
  }
};

// ============ OBTENER RUTA BASE ============
const getBasePath = () => {
  if (isPackaged) {
    // En producción: carpeta de recursos
    return path.join(app.getAppPath(), '..');
  } else {
    // En desarrollo: carpeta del proyecto
    return __dirname;
  }
};

const basePath = getBasePath();
const nodeExe = getNodeExePath();

console.log('📁 Base path:', basePath);
console.log('🟢 Node exe:', nodeExe);

// ============ CREAR VENTANA ELECTRON ============
const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(basePath, 'frontend/assets/icon.ico'),
  });

  // Cargar la aplicación
  mainWindow.loadURL('http://localhost:8080');

  // Mostrar DevTools en desarrollo
  if (!isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

// ============ INICIAR BACKEND ============
const startBackend = () => {
  console.log('🚀 Iniciando Backend...');

  const backendPath = path.join(basePath, 'backend', 'whatsapp-web.js');
  console.log('📄 Backend path:', backendPath);

  if (!fs.existsSync(backendPath)) {
    console.error('❌ Backend no encontrado en:', backendPath);
    return;
  }

  backendProcess = spawn(nodeExe, [backendPath], {
    cwd: basePath,
    stdio: 'inherit',
    windowsHide: false,
  });

  backendProcess.on('error', (err) => {
    console.error('❌ Error en Backend:', err.message);
  });

  backendProcess.on('close', (code) => {
    console.log(`⚠️ Backend cerrado con código ${code}`);
  });
};

// ============ INICIAR FRONTEND ============
const startFrontend = () => {
  console.log('🚀 Iniciando Frontend...');

  const serverPath = path.join(basePath, 'server.js');
  console.log('📄 Server path:', serverPath);

  if (!fs.existsSync(serverPath)) {
    console.error('❌ Server no encontrado en:', serverPath);
    return;
  }

  frontendProcess = spawn(nodeExe, [serverPath], {
    cwd: basePath,
    stdio: 'inherit',
    windowsHide: false,
  });

  frontendProcess.on('error', (err) => {
    console.error('❌ Error en Frontend:', err.message);
  });

  frontendProcess.on('close', (code) => {
    console.log(`⚠️ Frontend cerrado con código ${code}`);
  });
};

// ============ APP READY ============
app.on('ready', () => {
  console.log('⚡ Electron iniciado. Lanzando servicios...');

  startBackend();
  startFrontend();

  // Esperar 3-4 segundos
  setTimeout(() => {
    console.log('🪟 Abriendo ventana...');
    createWindow();
  }, 4000);
});

// ============ WINDOW-ALL-CLOSED ============
app.on('window-all-closed', () => {
  console.log('🛑 Cerrando procesos...');

  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill();
  }
  if (frontendProcess && !frontendProcess.killed) {
    frontendProcess.kill();
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ============ ACTIVATE ============
app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});