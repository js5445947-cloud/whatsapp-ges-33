const { Client, LocalAuth } = require('whatsapp-web.js');


const qrcode = require('qrcode-terminal');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const browserConfig = require('../config/browser-config');

const app = express();
app.use(cors());
app.use(express.json());

let client;
let isClientReady = false;
let qrCodeData = null;
let isSyncing = false;

// Inicializar cliente de WhatsApp

const initializeClient = () => {
  const puppeteerConfig = browserConfig.getPuppeteerConfig();
  
  if (!puppeteerConfig.executablePath) {
    console.warn('\n⚠️  ADVERTENCIA: Chrome no encontrado localmente');
    console.warn('    Se intentará usar Chrome del sistema o descargar\n');
  }

  client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: puppeteerConfig
  });

  // Evento: QR Code generado
  client.on('qr', (qr) => {
    console.log('👉 QR Code recibido. Escanea desde WhatsApp Web...');
    qrcode.generate(qr, { small: true });
    qrCodeData = qr;
    isClientReady = false;
    isSyncing = false;
  });

  // Evento: Cliente listo pero aún sincronizando
  client.on('ready', () => {
    console.log('⏳ Cliente lista base detectada. Iniciando sincronización completa...');
    isSyncing = true;
    
    // Fallback: Si pasan 5 segundos desde ready, consideramos sincronizado
    setTimeout(() => {
      if (!isClientReady && isSyncing) {
        console.log('✅ Sincronización completada (timeout)');
        isClientReady = true;
        isSyncing = false;
        console.log('============= CONEXIÓN 100% LISTA =============');
        console.log('✅ WhatsApp está completamente sincronizado');
        console.log('==============================================');
      }
    }, 5000);
  });

  // Evento: Cambio en chats (indica que ya sincronizó)
  client.on('change_chat', () => {
    if (!isClientReady && isSyncing) {
      console.log('✅ Chats sincronizados');
      isClientReady = true;
      isSyncing = false;
      console.log('============= CONEXIÓN 100% LISTA =============');
      console.log('✅ WhatsApp está completamente sincronizado');
      console.log('==============================================');
    }
  });

  // Evento: Cliente desconectado (IMPORTANTE - debe reiniciar correctamente)
  client.on('disconnected', async (reason) => {
    console.log('❌ WhatsApp desconectado');
    if (reason) console.log('   Razón:', reason);
    console.log('🔄 Limpiando sesión anterior...');
    
    isClientReady = false;
    isSyncing = false;
    qrCodeData = null;

    try {
      // Intenta destruir el cliente viejo completamente
      if (client) {
        await client.destroy().catch(err => {
          console.warn('Advertencia al destruir cliente:', err.message);
        });
        console.log('✅ Cliente anterior destruido correctamente');
      }
    } catch (e) {
      console.error("Error al destruir cliente:", e.message);
    }

    // Esperar 2 segundos antes de reiniciar para limpiar mejor
    console.log('⏳ Esperando 2 segundos antes de reiniciar...');
    setTimeout(() => {
      console.log('🔄 Reiniciando cliente para próximo usuario...');
      try {
        initializeClient();
      } catch (err) {
        console.error('Error al reiniciar cliente:', err.message);
        setTimeout(() => initializeClient(), 2000);
      }
    }, 2000);
  });

  // Evento: Error de autenticación
  client.on('auth_failure', (msg) => {
    console.log('❌ Error de autenticación:', msg);
    console.log('🔄 Reiniciando cliente...');
    
    isClientReady = false;
    isSyncing = false;
    qrCodeData = null;
    
    setTimeout(() => {
      try {
        initializeClient();
      } catch (err) {
        console.error('Error reiniciando:', err.message);
      }
    }, 2000);
  });

  // Iniciar cliente
  client.initialize();
};

// ============ RUTAS API ============

// Ruta: Estado de conexión
app.get('/api/status', (req, res) => {
  res.json({
    isReady: isClientReady,
    isSyncing: isSyncing,
    qrCode: qrCodeData
  });
});

// Ruta: Monitor de WhatsApp Web con estado e instrucciones
app.get('/api/whatsapp-web', (req, res) => {
  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>WhatsApp Web Monitor</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          padding: 20px;
        }
        .container {
          background: white;
          border-radius: 15px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
          padding: 40px;
          max-width: 700px;
          width: 100%;
        }
        h1 {
          color: #128c7e;
          margin-bottom: 5px;
          font-size: 32px;
          text-align: center;
        }
        .subtitle {
          color: #666;
          text-align: center;
          margin-bottom: 30px;
          font-size: 14px;
        }
        .status-section {
          background: #f9f9f9;
          padding: 25px;
          border-radius: 10px;
          margin-bottom: 25px;
          border-left: 5px solid #25d366;
        }
        .status {
          padding: 14px;
          border-radius: 8px;
          margin: 0;
          font-weight: 600;
          font-size: 16px;
          text-align: center;
        }
        .status.ready {
          background: #4CAF50;
          color: white;
        }
        .status.syncing {
          background: #FFC107;
          color: #333;
        }
        .status.waiting {
          background: #f44336;
          color: white;
        }
        .qr-section {
          margin: 30px 0;
          padding: 30px;
          background: linear-gradient(135deg, #e0f7fa 0%, #b2dfdb 100%);
          border-radius: 12px;
          border: 2px dashed #00897b;
          text-align: center;
        }
        .qr-display {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          min-height: 320px;
        }
        .qr-display img {
          max-width: 280px;
          height: auto;
          margin: 20px 0;
          border: 4px solid white;
          padding: 12px;
          border-radius: 8px;
          background: white;
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
        }
        .qr-display p {
          color: #00695c;
          font-size: 14px;
          margin: 10px 0;
          font-weight: 500;
        }
        .spinner {
          border: 4px solid #f3f3f3;
          border-top: 4px solid #25d366;
          border-radius: 50%;
          width: 50px;
          height: 50px;
          animation: spin 1s linear infinite;
          margin: 20px auto;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .instructions {
          background: #e3f2fd;
          padding: 25px;
          border-radius: 10px;
          margin: 20px 0;
          color: #0d47a1;
          border-left: 4px solid #1976d2;
        }
        .instructions h3 {
          margin-bottom: 15px;
          color: #0d47a1;
          font-size: 16px;
        }
        .instructions ol {
          margin-left: 20px;
          line-height: 1.8;
        }
        .instructions li {
          margin-bottom: 10px;
          font-size: 14px;
        }
        .note {
          background: #fff3cd;
          padding: 15px;
          border-radius: 8px;
          margin: 20px 0;
          color: #856404;
          border-left: 4px solid #ffc107;
          font-size: 13px;
          line-height: 1.6;
        }
        .timestamp {
          color: #999;
          font-size: 11px;
          text-align: center;
          margin-top: 20px;
          padding-top: 15px;
          border-top: 1px solid #eee;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📱 WhatsApp Web</h1>
        <p class="subtitle">Monitor de conexión - BIMCAT Consultants</p>
        
        <div class="status-section">
          <div id="statusContainer"></div>
        </div>
        
        <div class="qr-section">
          <div class="qr-display" id="qrDisplay">
            <p>🔄 Cargando código QR...</p>
            <div class="spinner"></div>
          </div>
        </div>

        <div class="instructions">
          <h3>📲 ¿Cómo conectar tu WhatsApp?</h3>
          <ol>
            <li>Abre la <strong>aplicación WhatsApp</strong> en tu teléfono celular</li>
            <li>Ve a <strong>Configuración → Dispositivos vinculados</strong></li>
            <li>Toca en <strong>"Vincular un dispositivo"</strong></li>
            <li><strong>Apunta tu cámara</strong> al código QR que aparece arriba</li>
            <li>Espera a que se <strong>sincronice completamente</strong> (5-10 segundos aprox)</li>
          </ol>
        </div>

        <div class="note">
          <strong>💡 Nota importante:</strong><br>
          Una vez conectado, tu WhatsApp Web estará activo en este navegador. 
          Podrás escribir mensajes, ver tus chats y usar todas las funciones de WhatsApp 
          sin necesidad de tener la app abierta en el teléfono.
        </div>

        <div class="timestamp" id="timestamp"></div>
      </div>

      <script>
        const statusContainer = document.getElementById('statusContainer');
        const qrDisplay = document.getElementById('qrDisplay');
        const timestamp = document.getElementById('timestamp');

        async function updateStatus() {
          try {
            const response = await fetch('http://localhost:3000/api/status');
            const data = await response.json();

            let statusHTML = '';
            if (data.isReady) {
              statusHTML = '<div class="status ready">✅ Conectado y sincronizado correctamente</div>';
              qrDisplay.innerHTML = '<p style="color: #2e7d32; font-size: 18px; margin: 40px 0;"><strong>✅ ¡Conexión exitosa!</strong></p><p style="color: #666;">Tu WhatsApp está completamente sincronizado y listo para usar.</p>';
            } else if (data.isSyncing) {
              statusHTML = '<div class="status syncing">⏳ Sincronizando chats y contactos...</div>';
              qrDisplay.innerHTML = '<p style="margin-bottom: 15px;">Por favor espera...</p><div class="spinner"></div><p style="color: #666; margin-top: 15px; font-size: 12px;">Este proceso puede tomar 5-10 segundos</p>';
            } else {
              statusHTML = '<div class="status waiting">⚠️ Esperando código QR</div>';
              
              if (data.qrCode) {
                const qrUrl = \`https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=\${encodeURIComponent(data.qrCode)}\`;
                qrDisplay.innerHTML = \`
                  <p style="margin-bottom: 15px;"><strong>📸 Escanea este código:</strong></p>
                  <img src="\${qrUrl}" alt="QR Code">
                  <p style="color: #d32f2f; margin-top: 15px; font-size: 12px;">⚠️ El código expira en 20 segundos. Si no logras escanear, espera a que se genere uno nuevo.</p>
                \`;
              }
            }

            statusContainer.innerHTML = statusHTML;
            timestamp.textContent = '⏱️ Última actualización: ' + new Date().toLocaleTimeString();
          } catch (error) {
            console.error('Error:', error);
            qrDisplay.innerHTML = '<p style="color: #d32f2f; font-size: 16px;">⚠️ Error de conexión</p>';
          }
        }

        updateStatus();
        setInterval(updateStatus, 2000);
      </script>
    </body>
    </html>
  `;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// Ruta: Obtener etiquetas con sincronización mejorada
app.get('/api/labels', async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ 
        error: 'WhatsApp no está sincronizado todavía',
        isSyncing: isSyncing,
        hint: 'Por favor espera a que el estado sea "100% listo"'
      });
    }

    console.log('🔄 Obteniendo etiquetas...');
    
    // Intenta obtener etiquetas
    let labels = [];
    try {
      labels = await Promise.race([
        client.getLabels(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 8000)
        )
      ]);
    } catch (e) {
      console.warn('Advertencia al obtener etiquetas:', e.message);
      labels = [];
    }

    const labelsData = [];
    for (const label of labels) {
      try {
        labelsData.push({
          id: label.id,
          name: label.name
        });
      } catch (e) {
        console.warn('Error procesando etiqueta:', e.message);
      }
    }

    console.log(`✅ Total de etiquetas: ${labelsData.length}`);
    res.json(labelsData);
  } catch (error) {
    console.error('Error al obtener etiquetas:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta: Obtener contactos de una etiqueta
app.get('/api/labels/:labelId/contacts', async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ error: 'WhatsApp no está sincronizado' });
    }

    const { labelId } = req.params;
    console.log(`📁 Cargando contactos de etiqueta: ${labelId}`);

    const label = await client.getLabelById(labelId);
    
    if (!label) {
      return res.status(404).json({ error: 'Etiqueta no encontrada' });
    }

    const chats = await label.getChats();
    const contacts = chats.map(chat => ({
      id: chat.id._serialized,
      name: chat.name || chat.id.user,
      number: chat.id.user,
      isGroup: chat.isGroup
    }));

    console.log(`✅ Contactos cargados: ${contacts.length}`);
    res.json(contacts);
  } catch (error) {
    console.error('Error al obtener contactos:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta: Enviar mensaje masivo
// Ruta: Enviar mensaje masivo (Soporta optimización de texto dinámico por contacto)
app.post('/api/send-message', async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ error: 'WhatsApp no está sincronizado' });
    }

    // Cambiamos 'message' por 'message' general o procesamiento dinámico si el front lo manda adaptado
    const { contactIds, message, delay, customizedMessages } = req.body;
    const results = [];

    for (let i = 0; i < contactIds.length; i++) {
      try {
        const chatId = contactIds[i];
        
        // Si el frontend nos envió un array de mensajes ya procesados aleatoriamente por cada contacto, lo usamos.
        // Si no, usamos el mensaje estático de siempre.
        const textToSend = (customizedMessages && customizedMessages[i]) ? customizedMessages[i] : message;

        await client.sendMessage(chatId, textToSend);
        results.push({ contactId: chatId, status: 'enviado' });
        console.log(`✅ Mensaje ${i + 1}/${contactIds.length} enviado de forma limpia`);
        
        if (i < contactIds.length - 1 && delay) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (error) {
        results.push({ contactId: contactIds[i], status: 'error', error: error.message });
        console.error(`❌ Error enviando a ${contactIds[i]}:`, error.message);
      }
    }

    res.json({ success: true, results });
  } catch (error) {
    console.error('Error en envío masivo:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta: Obtener grupos
app.get('/api/groups', async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ error: 'WhatsApp no está sincronizado' });
    }

    const chats = await client.getChats();
    const groups = chats.filter(chat => chat.isGroup).map(group => ({
      id: group.id._serialized,
      name: group.name
    }));

    res.json(groups);
  } catch (error) {
    console.error('Error al obtener grupos:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta: Direccionar contactos a grupo
app.post('/api/groups/add-members', async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ error: 'WhatsApp no está sincronizado' });
    }

    const { groupId, contactIds } = req.body;

    if (!groupId || !contactIds || contactIds.length === 0) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    const chat = await client.getChatById(groupId);
    
    if (!chat.isGroup) {
      return res.status(400).json({ error: 'El destino debe ser un grupo' });
    }

    // Filtrar solo usuarios individuales
    const onlyUsers = contactIds.filter(id => !id.includes('@g.us'));

    if (onlyUsers.length === 0) {
      return res.status(400).json({ error: 'No hay contactos válidos para añadir' });
    }

    await chat.addParticipants(onlyUsers);
    console.log(`✅ ${onlyUsers.length} contactos añadidos al grupo`);
    res.json({ success: true, message: 'Contactos direccionados con éxito' });
  } catch (error) {
    console.error('Error al añadir miembros:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta: Logout (cerrar sesión para próximo usuario)
app.post('/api/logout', async (req, res) => {
  try {
    console.log('🔄 Cerrando sesión...');
    if (client) {
      isClientReady = false;
      isSyncing = false;
      qrCodeData = null;
      
      // Primero intenta logout de forma segura
      try {
        await client.logout();
        console.log('✅ Logout completado');
      } catch (logoutError) {
        console.warn('⚠️ Logout con error (ignorado):', logoutError.message);
        // No es crítico si falla, continuamos
      }
      
      // Luego destruye el cliente
      try {
        await client.destroy();
        console.log('✅ Cliente destruido');
      } catch (destroyError) {
        console.warn('⚠️ Destroy con error (ignorado):', destroyError.message);
      }
      
      // Reinicia para el próximo usuario
      console.log('🔄 Reiniciando para próximo usuario...');
      setTimeout(() => {
        initializeClient();
      }, 1000);
      
      res.json({ success: true, message: 'Sesión cerrada. Esperando nuevo usuario...' });
    } else {
      res.status(400).json({ error: 'No hay sesión activa' });
    }
  } catch (error) {
    console.error('Error inesperado al cerrar sesión:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Iniciar servidor
const PORT = 3000;
console.log('🚀 Inicializando backend...');
initializeClient();

const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

app.post('/api/send-file', upload.single('file'), async (req, res) => {
  try {
    if (!isClientReady) {
      return res.status(400).json({ error: 'WhatsApp no está sincronizado' });
    }

    const { contactId, caption } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No se subió archivo' });
    }

    if (!contactId) {
      return res.status(400).json({ error: 'Falta contactId' });
    }

    const file = req.file;
    const messageMedia = new (require('whatsapp-web.js')).MessageMedia(
      file.mimetype,
      file.buffer.toString('base64'),
      file.originalname
    );

    await client.sendMessage(contactId, messageMedia, { caption: caption || '' });
    
    console.log(`✅ Archivo enviado a ${contactId}`);
    res.json({ success: true, message: 'Archivo enviado' });
  } catch (error) {
    console.error('Error al enviar archivo:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Backend corriendo en http://localhost:${PORT}`);
  console.log(`📱 WhatsApp Web disponible en http://localhost:${PORT}/api/whatsapp-web`);
  console.log('Esperando escaneo de QR...\n');
});