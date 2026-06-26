const API_URL = 'http://localhost:3000/api';
let selectedLabel = null;
let selectedContacts = [];
let isConnected = false;
let isSyncing = false;
let lastConnectionState = null; // Para evitar actualizaciones innecesarias

// ============ ELEMENTOS DEL DOM ============
const statusBadge = document.getElementById('status');
const syncStatus = document.getElementById('syncStatus');
const logoutBtn = document.getElementById('logoutBtn');
const openWebBtn = document.getElementById('openWebBtn');
const connectBtn = document.getElementById('connectBtn');
const labelSelect = document.getElementById('labelSelect');
const loadContactsBtn = document.getElementById('loadContactsBtn');
const refreshLabelsBtn = document.getElementById('refreshLabelsBtn');
const messageInput = document.getElementById('messageInput');
const delayInput = document.getElementById('delayInput');
const sendBtn = document.getElementById('sendBtn');
const groupSelect = document.getElementById('groupSelect');
const moveToGroupBtn = document.getElementById('moveToGroupBtn');

const connectionSection = document.getElementById('connectionSection');
const labelsSection = document.getElementById('labelsSection');
const contactsSection = document.getElementById('contactsSection');
const messageSection = document.getElementById('messageSection');
const resultsSection = document.getElementById('resultsSection');
const groupsSection = document.getElementById('groupsSection');

// Modal
const webModal = document.getElementById('webModal');
const closeWebBtn = document.getElementById('closeWebBtn');

// ============ FUNCIONES AUXILIARES ============

async function checkConnection() {
  try {
    const response = await fetch(`${API_URL}/status`);
    const data = await response.json();

    // Crear un estado actual
    const currentState = {
      isReady: data.isReady,
      isSyncing: data.isSyncing,
      hasQR: !!data.qrCode
    };

    // Solo actualizar si el estado cambió realmente
    const stateChanged = 
      !lastConnectionState ||
      lastConnectionState.isReady !== currentState.isReady ||
      lastConnectionState.isSyncing !== currentState.isSyncing ||
      lastConnectionState.hasQR !== currentState.hasQR;

    if (!stateChanged) {
      return; // No hacer nada si el estado es igual
    }

    lastConnectionState = currentState;

    if (data.isReady) {
      if (!isConnected) {
        setConnected(true);
      }
      isSyncing = false;
      showSyncStatus(false);
    } else if (data.isSyncing) {
      if (isConnected) {
        isConnected = false;
      }
      isSyncing = true;
      showSyncStatus(true);
      
      // Mostrar QR si existe
      if (data.qrCode) {
        showQRCode(data.qrCode);
      }
    } else if (data.qrCode) {
      if (isConnected) {
        setConnected(false);
      }
      isSyncing = false;
      showSyncStatus(false);
      showQRCode(data.qrCode);
    } else {
      if (isConnected) {
        setConnected(false);
      }
      isSyncing = false;
      showSyncStatus(false);
    }
  } catch (error) {
    console.error('Error al verificar conexión:', error);
    if (isConnected) {
      setConnected(false);
    }
  }
}

function showSyncStatus(syncing) {
  if (syncing) {
    syncStatus.style.display = 'inline-flex';
  } else {
    syncStatus.style.display = 'none';
  }
}

function showQRCode(qrData) {
  const qrImage = document.getElementById('qrImage');
  const qrContainer = document.getElementById('qrContainer');
  
  if (qrImage && qrContainer) {
    qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrData)}`;
    qrImage.style.display = 'block';
    
    // Solo cambiar el texto si no existe ya
    const pElement = qrContainer.querySelector('p');
    if (pElement && pElement.textContent === 'Cargando código QR...') {
      pElement.textContent = '📸 ¡Escanea este código QR con tu teléfono!';
    }
    
    connectBtn.style.display = 'none';
  }
}

function setConnected(connected) {
  isConnected = connected;

  if (connected) {
    statusBadge.textContent = 'Conectado ✅';
    statusBadge.classList.remove('disconnected');
    statusBadge.classList.add('connected');
    logoutBtn.style.display = 'inline-block';
    openWebBtn.style.display = 'inline-block';
    connectionSection.style.display = 'none';
    labelsSection.style.display = 'block';
    
    const qrImage = document.getElementById('qrImage');
    if (qrImage) qrImage.style.display = 'none';
    
    loadLabels();
    loadGroups();
  } else {
    statusBadge.textContent = 'Desconectado ❌';
    statusBadge.classList.remove('connected');
    statusBadge.classList.add('disconnected');
    logoutBtn.style.display = 'none';
    openWebBtn.style.display = 'none';
    connectionSection.style.display = 'block';
    labelsSection.style.display = 'none';
    contactsSection.style.display = 'none';
    messageSection.style.display = 'none';
    resultsSection.style.display = 'none';
    groupsSection.style.display = 'none';
  }
}

async function loadLabels() {
  const labelLoader = document.getElementById('labelLoader');
  labelLoader.style.display = 'block';

  try {
    const response = await fetch(`${API_URL}/labels`);
    
    if (!response.ok) {
      throw new Error('Error cargando etiquetas');
    }
    
    const labels = await response.json();

    labelSelect.innerHTML = '<option value="">-- Selecciona una etiqueta --</option>';
    labels.forEach(label => {
      const option = document.createElement('option');
      option.value = label.id;
      option.textContent = label.name;
      labelSelect.appendChild(option);
    });

    console.log(`✅ Etiquetas cargadas: ${labels.length}`);
  } catch (error) {
    console.error('Error al cargar etiquetas:', error);
    // No mostrar alerta cada vez, solo loguear
  } finally {
    labelLoader.style.display = 'none';
  }
}

async function loadGroups() {
  try {
    const response = await fetch(`${API_URL}/groups`);
    if (!response.ok) throw new Error('Error en grupos');
    
    const groups = await response.json();

    if (groupSelect) {
      groupSelect.innerHTML = '<option value="">-- Selecciona un Grupo de Destino --</option>';
      groups.forEach(group => {
        const option = document.createElement('option');
        option.value = group.id;
        option.textContent = group.name;
        groupSelect.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Error al cargar grupos:', error);
  }
}

async function loadContacts() {
  const labelId = labelSelect.value;

  if (!labelId) {
    alert('Selecciona una etiqueta primero');
    return;
  }

  const contactsLoader = document.getElementById('contactsLoader');
  contactsLoader.style.display = 'block';

  try {
    const response = await fetch(`${API_URL}/labels/${labelId}/contacts`);
    
    if (!response.ok) {
      throw new Error('Error cargando contactos');
    }
    
    const contacts = await response.json();

    selectedLabel = labelId;
    selectedContacts = contacts;
    displayContacts(contacts);
    
    contactsSection.style.display = 'block';
    messageSection.style.display = 'block';
    groupsSection.style.display = 'block';
  } catch (error) {
    console.error('Error al cargar contactos:', error);
    alert('Error al cargar contactos');
  } finally {
    contactsLoader.style.display = 'none';
  }
}

function displayContacts(contacts) {
  const contactsList = document.getElementById('contactsList');
  contactsList.innerHTML = '';

  if (contacts.length === 0) {
    contactsList.innerHTML = '<p style="text-align: center; color: #666;">No hay contactos en esta etiqueta</p>';
    return;
  }

  const list = document.createElement('ul');
  list.style.listStyle = 'none';
  list.style.padding = '0';

  contacts.forEach(contact => {
    const li = document.createElement('li');
    const icon = contact.isGroup ? '👥 [GRUPO]' : '👤';
    const itemStyle = contact.isGroup ? 'color: #007bff; font-weight: bold;' : 'color: #333;';

    li.innerHTML = `
      <label style="display: flex; gap: 10px; align-items: center; margin-bottom: 0; ${itemStyle}; cursor: pointer;">
        <input type="checkbox" value="${contact.id}" checked class="contact-checkbox">
        <span>${icon} ${contact.name} ${contact.isGroup ? '' : `(${contact.number})`}</span>
      </label>
    `;
    list.appendChild(li);
  });

  contactsList.appendChild(list);
}

// Función definitiva basada en bloques estándar {opción1|opción2}
function parseSpintax(text) {
  // Busca cualquier cosa que esté encerrada entre llaves { }
  const spintaxPattern = /\{([^}]+)\}/g;

  return text.replace(spintaxPattern, (match, contents) => {
    // Dividimos las opciones internas usando la barra vertical
    const options = contents.split('|');
    
    // Elegimos una opción completamente al azar
    const randomIndex = Math.floor(Math.random() * options.length);
    
    // Devolvemos la opción elegida quitando espacios innecesarios
    return options[randomIndex].trim();
  });
}

async function sendMessages() {
  if (!messageInput.value.trim()) {
    alert('Escribe un mensaje primero');
    return;
  }

  const selectedCheckboxes = document.querySelectorAll('.contact-checkbox:checked');
  if (selectedCheckboxes.length === 0) {
    alert('Selecciona al menos un destinatario');
    return;
  }

  const contactIds = Array.from(selectedCheckboxes).map(cb => cb.value);
  const rawMessage = messageInput.value;
  const delay = parseInt(delayInput.value) || 2000;

  // Generamos un mensaje único y aleatorio independiente por cada contacto de la lista
  const customizedMessages = contactIds.map(() => parseSpintax(rawMessage));

  try {
    sendBtn.disabled = true;
    sendBtn.textContent = 'Enviando...';

    const response = await fetch(`${API_URL}/send-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        contactIds, 
        message: rawMessage, // Fallback
        customizedMessages,  // Lista de mensajes con variaciones aleatorias aplicadas
        delay 
      })
    });

    const result = await response.json();
    displayResults(result.results);
    resultsSection.style.display = 'block';
  } catch (error) {
    console.error('Error al enviar:', error);
    alert('Error al enviar mensajes');
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Enviar Mensajes';
  }
}
async function addContactsToGroup() {
  const groupId = groupSelect.value;
  if (!groupId) {
    alert('Selecciona un grupo de destino');
    return;
  }

  const selectedCheckboxes = document.querySelectorAll('.contact-checkbox:checked');
  if (selectedCheckboxes.length === 0) {
    alert('Selecciona al menos un contacto');
    return;
  }

  const contactIds = Array.from(selectedCheckboxes).map(cb => cb.value);

  try {
    moveToGroupBtn.disabled = true;
    moveToGroupBtn.textContent = 'Añadiendo...';

    const response = await fetch(`${API_URL}/groups/add-members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId, contactIds })
    });

    const result = await response.json();

    if (response.ok && result.success) {
      alert('✅ ¡Contactos direccionados al grupo exitosamente!');
    } else {
      alert(`❌ Error: ${result.error || 'No se pudieron añadir miembros'}`);
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error de red');
  } finally {
    moveToGroupBtn.disabled = false;
    moveToGroupBtn.textContent = 'Añadir Contactos al Grupo';
  }
}

function displayResults(results) {
  const resultsList = document.getElementById('resultsList');
  resultsList.innerHTML = '';

  const successCount = results.filter(r => r.status === 'enviado').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  const summary = document.createElement('div');
  summary.className = 'results-summary';
  summary.innerHTML = `
    <p>✅ <strong>Enviados:</strong> ${successCount}</p>
    <p>❌ <strong>Errores:</strong> ${errorCount}</p>
  `;
  resultsList.appendChild(summary);

  const list = document.createElement('ul');
  results.forEach(result => {
    const li = document.createElement('li');
    if (result.status === 'enviado') {
      li.innerHTML = `<span class="success">✅ Enviado a ${result.contactId}</span>`;
    } else {
      li.innerHTML = `<span class="error">❌ Error en ${result.contactId}: ${result.error}</span>`;
    }
    list.appendChild(li);
  });

  resultsList.appendChild(list);
}

// ============ MANEJO DE ARCHIVOS ============

let selectedFile = null;

const fileDropZone = document.getElementById('fileDropZone');
const fileInput = document.getElementById('fileInput');
const selectedFileInfo = document.getElementById('selectedFileInfo');

// Click para seleccionar archivo
fileDropZone.addEventListener('click', () => {
  fileInput.click();
});

// Cambio de archivo
fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    handleFileSelect(file);
  }
});

// Drag & Drop
fileDropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  fileDropZone.classList.add('dragover');
});

fileDropZone.addEventListener('dragleave', () => {
  fileDropZone.classList.remove('dragover');
});

fileDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  fileDropZone.classList.remove('dragover');
  
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFileSelect(files[0]);
  }
});

function handleFileSelect(file) {
  // Validar tamaño (máximo 16MB para WhatsApp)
  const maxSize = 16 * 1024 * 1024;
  if (file.size > maxSize) {
    alert('❌ El archivo es muy grande (máximo 16MB)');
    return;
  }

  selectedFile = file;
  
  // Mostrar información del archivo
  const fileIcon = getFileIcon(file.type);
  const fileSize = (file.size / 1024 / 1024).toFixed(2);
  
  selectedFileInfo.innerHTML = `
    <div class="file-icon">${fileIcon}</div>
    <div class="file-details">
      <div class="file-name">${file.name}</div>
      <div class="file-size">${fileSize} MB</div>
    </div>
    <button class="remove-file">Eliminar</button>
  `;

  // Eliminar archivo
  selectedFileInfo.querySelector('.remove-file').addEventListener('click', () => {
    selectedFile = null;
    selectedFileInfo.innerHTML = '';
    fileInput.value = '';
  });
}

function getFileIcon(mimeType) {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.includes('pdf')) return '📄';
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
  return '📎';
}

async function sendMessagesWithFile() {
  const selectedCheckboxes = document.querySelectorAll('.contact-checkbox:checked');
  if (selectedCheckboxes.length === 0) {
    alert('Selecciona al menos un destinatario');
    return;
  }

  const contactIds = Array.from(selectedCheckboxes).map(cb => cb.value);
  const delay = parseInt(delayInput.value) || 2000;
  const results = [];

  try {
    sendBtn.disabled = true;
    sendBtn.textContent = 'Enviando...';

    for (let i = 0; i < contactIds.length; i++) {
      try {
        const contactId = contactIds[i];
        
        if (selectedFile) {
          // Enviar archivo
          const formData = new FormData();
          formData.append('contactId', contactId);
          formData.append('file', selectedFile);
            formData.append('caption', parseSpintax(messageInput.value || ''));

          const response = await fetch(`${API_URL}/send-file`, {
            method: 'POST',
            body: formData
          });

          const result = await response.json();
          
          if (response.ok) {
            results.push({ contactId, status: 'enviado' });
            console.log(`✅ Archivo ${i + 1}/${contactIds.length} enviado`);
          } else {
            results.push({ contactId, status: 'error', error: result.error });
          }
        } else {
          // Enviar solo mensaje
          const rawMessage = messageInput.value.trim();
          if (!rawMessage) {
            results.push({ contactId, status: 'error', error: 'Mensaje vacío' });
            continue;
          }

          const customizedMessage = parseSpintax(rawMessage);
          
          const response = await fetch(`${API_URL}/send-message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              contactIds: [contactId], 
              customizedMessages: [customizedMessage],
              delay: 0
            })
          });

          const result = await response.json();
          
          if (response.ok && result.success) {
            results.push({ contactId, status: 'enviado' });
            console.log(`✅ Mensaje ${i + 1}/${contactIds.length} enviado`);
          } else {
            results.push({ contactId, status: 'error', error: 'Error al enviar' });
          }
        }

        if (i < contactIds.length - 1 && delay) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (error) {
        results.push({ contactId: contactIds[i], status: 'error', error: error.message });
      }
    }

    displayResults(results);
    resultsSection.style.display = 'block';
  } catch (error) {
    console.error('Error:', error);
    alert('Error al enviar');
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Enviar Mensajes';
  }
}
// ============ EVENT LISTENERS ============

connectBtn.addEventListener('click', checkConnection);
loadContactsBtn.addEventListener('click', loadContacts);
refreshLabelsBtn.addEventListener('click', loadLabels);
sendBtn.addEventListener('click', sendMessagesWithFile);
moveToGroupBtn.addEventListener('click', addContactsToGroup);

// Botón para abrir WhatsApp Web
openWebBtn.addEventListener('click', () => {
  webModal.style.display = 'flex';
});

closeWebBtn.addEventListener('click', () => {
  webModal.style.display = 'none';
});

// Cerrar modal al hacer click fuera
webModal.addEventListener('click', (e) => {
  if (e.target === webModal) {
    webModal.style.display = 'none';
  }
});

// Logout mejorado
logoutBtn.addEventListener('click', async () => {
  const confirmar = confirm('¿Desconectar este dispositivo? Otro usuario podrá conectar su WhatsApp.');
  if (!confirmar) return;

  try {
    logoutBtn.disabled = true;
    logoutBtn.textContent = 'Cerrando...';
    
    const response = await fetch(`${API_URL}/logout`, { method: 'POST' });
    const result = await response.json();

    if (result.success) {
      isConnected = false;
      lastConnectionState = null; // Reset para permitir recheck
      selectedLabel = null;
      selectedContacts = [];
      
      // Mostrar QR container de nuevo
      const qrContainer = document.getElementById('qrContainer');
      qrContainer.querySelector('p').textContent = 'Cargando nuevo código QR...';
      const qrImage = document.getElementById('qrImage');
      if (qrImage) qrImage.style.display = 'none';
      
      // Esperar y recargar
      await new Promise(resolve => setTimeout(resolve, 2000));
      checkConnection();
    }
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    alert('Error al cerrar sesión');
  } finally {
    logoutBtn.disabled = false;
    logoutBtn.textContent = 'Cerrar Sesión';
  }
});

// ============ INICIALIZACIÓN ============

window.addEventListener('load', () => {
  console.log('🚀 App iniciada. Conectando al backend...');
  checkConnection();
  // Aumentar intervalo a 3 segundos para menos recargas
  setInterval(checkConnection, 3000);
});