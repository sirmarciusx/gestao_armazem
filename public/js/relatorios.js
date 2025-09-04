document.addEventListener('DOMContentLoaded', () => {
    // --- AUTENTICAÇÃO E CONFIGURAÇÃO INICIAL ---
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    // Helper para adicionar o token de autorização a todas as chamadas fetch
    const fetchWithAuth = (url, options = {}) => {
        const headers = { ...options.headers, 'Authorization': `Bearer ${token}` };
        return fetch(url, { ...options, headers });
    };

    // --- SELETORES DE ELEMENTOS DO DOM ---
    // Relatório de Vendas
    const filterButtons = document.querySelectorAll('.report-filters button');
    const summaryTotal = document.getElementById('summary-total');
    const summaryCount = document.getElementById('summary-count');
    const salesList = document.getElementById('sales-list');
    
    // Relatório de Estoque Baixo
    const generateLowStockBtn = document.getElementById('generate-low-stock-btn');
    const lowStockList = document.getElementById('low-stock-list');

    // Helper para formatar moeda
    const formatCurrency = (value) =>
        new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);

    // --- LÓGICA DO RELATÓRIO DE VENDAS POR PERÍODO ---
    async function fetchSalesReport(startDate, endDate) {
        salesList.innerHTML = `<tr><td colspan="4">Carregando...</td></tr>`;
        
        const start = `${startDate.toISOString().slice(0, 10)} 00:00:00`;
        const end = `${endDate.toISOString().slice(0, 10)} 23:59:59`;

        try {
            const response = await fetchWithAuth(`/api/relatorios/vendas?inicio=${start}&fim=${end}`);
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Erro ao buscar relatório');
            }
            
            const result = await response.json();
            renderSalesReport(result.data);

        } catch (error) {
            console.error('Falha ao gerar relatório de vendas:', error);
            salesList.innerHTML = `<tr><td colspan="4">${error.message}</td></tr>`;
        }
    }

    function renderSalesReport(sales) {
        if (sales.length === 0) {
            salesList.innerHTML = `<tr><td colspan="4">Nenhuma venda encontrada no período.</td></tr>`;
            summaryTotal.textContent = formatCurrency(0);
            summaryCount.textContent = 0;
            return;
        }

        let totalFaturado = 0;
        salesList.innerHTML = '';
        
        sales.forEach(sale => {
            totalFaturado += sale.valor_total;
            const tr = document.createElement('tr');
            const dataFormatada = new Date(sale.data_venda).toLocaleString('pt-BR');
            tr.innerHTML = `
                <td>${sale.id}</td>
                <td>${dataFormatada}</td>
                <td>${sale.itens.replace(/;/g, '<br>')}</td>
                <td>${formatCurrency(sale.valor_total)}</td>
            `;
            salesList.appendChild(tr);
        });

        summaryTotal.textContent = formatCurrency(totalFaturado);
        summaryCount.textContent = sales.length;
    }

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const period = button.dataset.period;
            const today = new Date();
            let startDate = new Date();
            
            if (period === 'today') {
                startDate = today;
            } else if (period === 'week') {
                startDate.setDate(today.getDate() - 6);
            } else if (period === 'month') {
                startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            }
            
            fetchSalesReport(startDate, today);
        });
    });

    // --- LÓGICA DO RELATÓRIO DE ESTOQUE BAIXO ---
    async function fetchLowStockReport() {
        lowStockList.innerHTML = `<tr><td colspan="4">Carregando...</td></tr>`;

        try {
            const response = await fetchWithAuth(`/api/relatorios/estoque-baixo`);
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Erro ao buscar relatório');
            }
            
            const result = await response.json();
            renderLowStockReport(result.data);

        } catch (error) {
            console.error('Falha ao gerar relatório de estoque baixo:', error);
            lowStockList.innerHTML = `<tr><td colspan="4">${error.message}</td></tr>`;
        }
    }

    function renderLowStockReport(products) {
        if (products.length === 0) {
            lowStockList.innerHTML = `<tr><td colspan="4">Nenhum produto com estoque baixo encontrado.</td></tr>`;
            return;
        }

        lowStockList.innerHTML = '';
        
        products.forEach(product => {
            const tr = document.createElement('tr');
            tr.style.backgroundColor = '#fff0f0';
            tr.style.color = '#a10e0e';
            tr.innerHTML = `
                <td>${product.id}</td>
                <td>${product.nome}</td>
                <td>${product.quantidade}</td>
                <td>${product.estoque_minimo}</td>
            `;
            lowStockList.appendChild(tr);
        });
    }

    generateLowStockBtn.addEventListener('click', fetchLowStockReport);
});