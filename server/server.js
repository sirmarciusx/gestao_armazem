// server/server.js

const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const setupRoutes = require('./routes');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'database', 'armazem.db');

// Função principal que orquestra a inicialização do servidor
async function initializeServer() {
    const db = await connectToDatabase();
    console.log('Conectado ao banco de dados SQLite.');

    await createAndUpdateTables(db);
    await seedUsers(db);

    app.use(express.static(path.join(__dirname, '../public')));
    app.use(express.json());
    app.use('/api', setupRoutes(db));
    app.get('/', (req, res) => { res.redirect('/index.html'); });

    app.listen(PORT, () => {
        console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
}

function connectToDatabase() {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(DB_PATH, (err) => {
            if (err) { console.error('Erro ao conectar ao banco de dados:', err.message); reject(err); } 
            else { resolve(db); }
        });
    });
}

// Renomeada para maior clareza e com a nova coluna
async function createAndUpdateTables(db) {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run(`
                CREATE TABLE IF NOT EXISTS produtos (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nome TEXT NOT NULL UNIQUE,
                    quantidade INTEGER NOT NULL DEFAULT 0,
                    preco REAL DEFAULT 0.0,
                    estoque_minimo INTEGER DEFAULT 0
                );
            `);
            
            // Adiciona a coluna is_active para o "soft delete"
            db.run("ALTER TABLE produtos ADD COLUMN is_active INTEGER DEFAULT 1", () => {});

            db.run(`
                CREATE TABLE IF NOT EXISTS vendas (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
                    valor_total REAL NOT NULL
                );
            `);
            db.run(`
                CREATE TABLE IF NOT EXISTS venda_itens (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    venda_id INTEGER,
                    produto_id INTEGER,
                    produto_nome TEXT,
                    quantidade INTEGER NOT NULL,
                    preco_unitario REAL NOT NULL,
                    FOREIGN KEY (venda_id) REFERENCES vendas(id),
                    FOREIGN KEY (produto_id) REFERENCES produtos(id)
                );
            `);
            db.run(`
                CREATE TABLE IF NOT EXISTS usuarios (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL CHECK(role IN ('gerente', 'operador'))
                )
            `, (err) => {
                if (err) { console.error("Erro ao criar/atualizar tabelas:", err); return reject(err); }
                console.log('Tabelas verificadas/atualizadas com sucesso.');
                resolve();
            });
        });
    });
}

// (O restante do arquivo, como a função seedUsers, permanece o mesmo)
async function seedUsers(db) { const insertUserSql = `INSERT OR IGNORE INTO usuarios (username, password_hash, role) VALUES (?, ?, ?)`; const gerenteHash = await bcrypt.hash('senha123', 10); await new Promise(resolve => db.run(insertUserSql, ['gerente', gerenteHash, 'gerente'], resolve)); const operadorHash = await bcrypt.hash('senha456', 10); await new Promise(resolve => db.run(insertUserSql, ['operador', operadorHash, 'operador'], resolve)); console.log('Usuários padrão verificados/criados.'); }
initializeServer().catch(err => { console.error("Falha fatal ao inicializar o servidor:", err); process.exit(1); });