const express = require('express');
const path = require('path');

const app = express();
const PORT = 8080;

// process.cwd() apunta a la carpeta real de Windows donde tus colegas ejecutan el .exe
const carpetaFrontend = path.join(process.cwd(), 'frontend');

// Servir los archivos estáticos (CSS, JS, imágenes) desde la carpeta real
app.use(express.static(carpetaFrontend));

// Enviar el index.html desde la carpeta real
app.get('/', (req, res) => {
  res.sendFile(path.join(carpetaFrontend, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🌐 Frontend corriendo en http://localhost:${PORT}`);
});