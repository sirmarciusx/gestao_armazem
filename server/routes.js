const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { verifyToken, checkRole, SECRET_KEY } = require('./auth');

function criarBackupVenda(itensVendidos, valorTotalVenda) {
    const agora = new Date();
    const timestamp = agora.toISOString().replace(/[:.]/g, '-');
    const nomeArquivo = `venda-${timestamp}.json`;
    const caminhoBackup = path.join(__dirname, 'backups', nomeArquivo);

    const dadosVenda = {
        data: agora.toLocaleString('pt-BR'),
        valor_total: valorTotalVenda,
        itens: itensVendidos
    };

    fs.writeFile(caminhoBackup, JSON.stringify(dadosVenda, null, 2), (err) => {
        if (err) {
            console.error("Erro ao salvar backup da venda:", err);
        } else {
            console.log(`Backup da venda salvo em: ${nomeArquivo}`);
        }
    });
}

function setupRoutes(db) {
    // ROTA DE AUTENTICAÇÃO (PÚBLICA)
    router.post('/login', (req, res) => {
        const { username, password } = req.body;
        const sql = `SELECT * FROM usuarios WHERE username = ?`;
        
        db.get(sql, [username], async (err, user) => {
            if (err) return res.status(500).json({ error: 'Erro no servidor.' });
            if (!user) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

            const match = await bcrypt.compare(password, user.password_hash);
            if (!match) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

            const token = jwt.sign(
                { id: user.id, username: user.username, role: user.role },
                SECRET_KEY,
                { expiresIn: '8h' }
            );
            res.json({ message: 'Login bem-sucedido!', token });
        });
    });

    // ROTA para buscar estatísticas do Dashboard (apenas Gerente)
    router.get('/dashboard/stats', verifyToken, checkRole('gerente'), (req, res) => {
        const stats = {};
        const today = new Date().toISOString().slice(0, 10);

        const faturamentoSql = `SELECT SUM(valor_total) as total FROM vendas WHERE DATE(data_venda, 'localtime') = DATE(?)`;
        const vendasSql = `SELECT COUNT(id) as count FROM vendas WHERE DATE(data_venda, 'localtime') = DATE(?)`;
        const estoqueBaixoSql =
            `SELECT COUNT(id) as count FROM produtos WHERE is_active = 1 AND quantidade <= estoque_minimo AND estoque_minimo > 0`;

        db.get(faturamentoSql, [today], (err, row) => {
            if (err) return res.status(500).json({ error: 'Erro ao buscar faturamento.' });
            stats.faturamento_hoje = row.total || 0;

            db.get(vendasSql, [today], (err, row) => {
                if (err) return res.status(500).json({ error: 'Erro ao buscar contagem de vendas.' });
                stats.vendas_hoje = row.count || 0;

                db.get(estoqueBaixoSql, [], (err, row) => {
                    if (err) return res.status(500).json({ error: 'Erro ao buscar contagem de estoque baixo.' });
                    stats.estoque_baixo = row.count || 0;
                    
                    res.json({ data: stats });
                });
            });
        });
    });

    // Rota GET para buscar produtos (apenas ativos)
    router.get('/produtos', verifyToken, (req, res) => {
        const sql = `SELECT * FROM produtos WHERE is_active = 1 ORDER BY nome`;
        db.all(sql, [], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Erro ao buscar produtos' });
            res.json({ message: 'Produtos listados com sucesso', data: rows });
        });
    });

    // Rota POST para criar um novo produto (apenas Gerente)
    router.post('/produtos', verifyToken, checkRole('gerente'), (req, res) => {
        const { nome, quantidade, preco, estoque_minimo } = req.body;
        if (!nome || quantidade === undefined)
            return res.status(400).json({ error: 'Nome e quantidade são obrigatórios.' });
        
        const sql = `INSERT INTO produtos (nome, quantidade, preco, estoque_minimo) VALUES (?, ?, ?, ?)`;
        db.run(sql, [nome, quantidade, preco || 0, estoque_minimo || 0], function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao cadastrar produto. O nome já pode existir.' });
            res.status(201).json({ message: 'Produto cadastrado com sucesso!', data: { id: this.lastID } });
        });
    });

    // Rota PUT para ATUALIZAR um produto existente (apenas Gerente)
    router.put('/produtos/:id', verifyToken, checkRole('gerente'), (req, res) => {
        const { nome, preco, estoque_minimo } = req.body;
        const { id } = req.params;
        if (!nome || preco === undefined || estoque_minimo === undefined)
            return res.status(400).json({ error: 'Nome, preço e estoque mínimo são obrigatórios.' });
        
        const sql = `UPDATE produtos SET nome = ?, preco = ?, estoque_minimo = ? WHERE id = ?`;
        db.run(sql, [nome, preco, estoque_minimo, id], function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao atualizar produto. O nome já pode existir.' });
            if (this.changes === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
            res.json({ message: 'Produto atualizado com sucesso!' });
        });
    });

    // Rota DELETE para "remover" (inativar) um produto (apenas Gerente)
    router.delete('/produtos/:id', verifyToken, checkRole('gerente'), (req, res) => {
        const { id } = req.params;
        const sql = `UPDATE produtos SET is_active = 0 WHERE id = ?`;
        db.run(sql, id, function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao remover produto.' });
            if (this.changes === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
            res.json({ message: 'Produto removido com sucesso!' });
        });
    });

    // Rota POST para adicionar estoque (apenas Gerente)
    router.post('/produtos/estoque', verifyToken, checkRole('gerente'), (req, res) => {
        const { produtoId, quantidadeAdicionar } = req.body;
        if (!produtoId || !quantidadeAdicionar)
            return res.status(400).json({ error: 'ID do produto e quantidade são obrigatórios.' });
        
        const sql = `UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?`;
        db.run(sql, [quantidadeAdicionar, produtoId], function(err) {
            if (err) return res.status(500).json({ error: 'Erro ao atualizar estoque.' });
            if (this.changes === 0) return res.status(404).json({ error: 'Produto não encontrado.' });
            res.json({ message: 'Estoque atualizado com sucesso!' });
        });
    });
    
    // Rota POST para registrar uma nova venda
    router.post('/vendas', verifyToken, (req, res) => {
        const itensVendidos = req.body.itens;
        if (!itensVendidos || !Array.isArray(itensVendidos) || itensVendidos.length === 0) {
            return res.status(400).json({ error: 'A lista de itens vendidos é inválida.' });
        }
        let valorTotalVenda = itensVendidos.reduce((total, item) => total + (item.preco * item.quantidade), 0);

        db.serialize(() => {
            db.run("BEGIN TRANSACTION;");
            const promisesEstoque = itensVendidos.map(item => {
                return new Promise((resolve, reject) => {
                    const sql = `UPDATE produtos SET quantidade = quantidade - ? WHERE id = ? AND quantidade >= ?`;
                    db.run(sql, [item.quantidade, item.id, item.quantidade], function(err) {
                        if (err) return reject(new Error('Erro no banco de dados ao atualizar estoque.'));
                        if (this.changes === 0)
                            return reject(new Error(`Estoque insuficiente para o produto: ${item.nome}`));
                        resolve();
                    });
                });
            });

            Promise.all(promisesEstoque)
                .then(() => {
                    const sqlVenda = `INSERT INTO vendas (valor_total) VALUES (?)`;
                    db.run(sqlVenda, [valorTotalVenda], function(err) {
                        if (err) {
                            db.run("ROLLBACK;");
                            return res.status(500).json({ error: 'Erro ao registrar a venda.' });
                        }
                        const vendaId = this.lastID;
                        const sqlItem =
                            `INSERT INTO venda_itens (venda_id, produto_id, produto_nome, quantidade, preco_unitario) VALUES (?, ?, ?, ?, ?)`;
                        const promisesItens = itensVendidos.map(item => {
                            return new Promise((resolve, reject) => {
                                db.run(
                                    sqlItem,
                                    [vendaId, item.id, item.nome, item.quantidade, item.preco],
                                    (itemErr) => {
                                        if (itemErr)
                                            return reject(new Error('Erro ao registrar item da venda.'));
                                        resolve();
                                    }
                                );
                            });
                        });
                        Promise.all(promisesItens)
                            .then(() => {
                                db.run("COMMIT;");
                                criarBackupVenda(itensVendidos, valorTotalVenda);
                                res.status(201).json({ message: 'Venda registrada com sucesso!' });
                            })
                            .catch(error => { db.run("ROLLBACK;"); res.status(500).json({ error: error.message }); });
                    });
                })
                .catch(error => { db.run("ROLLBACK;"); res.status(400).json({ error: error.message }); });
        });
    });

    // ROTA para buscar relatório de vendas
    router.get('/relatorios/vendas', verifyToken, checkRole('gerente'), (req, res) => {
        const { inicio, fim } = req.query;
        if (!inicio || !fim) return res.status(400).json({ error: 'Data de início e fim são obrigatórias.' });
        const sql =
            `SELECT v.id, strftime('%Y-%m-%dT%H:%M:%SZ', v.data_venda) as data_venda, v.valor_total, GROUP_CONCAT(vi.produto_nome || ' (' || vi.quantidade || 'x)', '; ') as itens FROM vendas v JOIN venda_itens vi ON v.id = vi.venda_id WHERE v.data_venda BETWEEN ? AND ? GROUP BY v.id ORDER BY v.data_venda DESC;`;
        db.all(sql, [inicio, fim], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Erro ao buscar relatório de vendas.' });
            res.json({ data: rows });
        });
    });

    // ROTA para buscar relatório de estoque baixo
    router.get('/relatorios/estoque-baixo', verifyToken, checkRole('gerente'), (req, res) => {
        const sql =
            `SELECT id, nome, quantidade, estoque_minimo FROM produtos WHERE is_active = 1 AND quantidade <= estoque_minimo AND estoque_minimo > 0 ORDER BY nome;`;
        db.all(sql, [], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Erro ao buscar relatório de estoque baixo.' });
            res.json({ data: rows });
        });
    });

    return router;
}

module.exports = setupRoutes;