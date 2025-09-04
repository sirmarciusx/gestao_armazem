const jwt = require('jsonwebtoken');
const SECRET_KEY = 'sua_chave_super_secreta_e_dificil'; // Mude isso em um projeto real!

// Middleware para verificar o token JWT
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Formato: Bearer TOKEN

    if (!token) return res.status(401).json({ error: 'Acesso negado. Nenhum token fornecido.' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token inválido.' });
        req.user = user; // Adiciona os dados do usuário (ex: { id, username, role }) ao objeto da requisição
        next();
    });
}

// Middleware para verificar se o usuário tem a permissão necessária
function checkRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) {
            return res.status(403).json({ error: 'Acesso proibido. Permissão insuficiente.' });
        }
        next();
    };
}

module.exports = { verifyToken, checkRole, SECRET_KEY };
