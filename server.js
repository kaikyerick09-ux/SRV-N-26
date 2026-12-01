
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Permite receber dados JSON
app.use(express.json());

// Servir os arquivos da pasta public
app.use(express.static(path.join(__dirname, "public")));

// Rota principal
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
