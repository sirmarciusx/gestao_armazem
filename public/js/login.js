document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const errorP = document.getElementById('login-error');

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorP.textContent = '';

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Erro de autenticação.');
            }

            // Se o login for bem-sucedido, salva o token e redireciona
            localStorage.setItem('authToken', result.token);
            window.location.href = '/dashboard.html'; // Redireciona para o painel

        } catch (error) {
            console.error('Falha no login:', error);
            errorP.textContent = error.message;
        }
    });
});
