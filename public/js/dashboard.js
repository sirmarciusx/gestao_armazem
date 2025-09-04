document.addEventListener('DOMContentLoaded', () => {
    // --- AUTENTICAÇÃO E CONFIGURAÇÃO INICIAL ---
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userRole = payload.role;
    const fetchWithAuth = (url, options = {}) => {
        const headers = { ...options.headers, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
        return fetch(url, { ...options, headers });
    };

    // --- Variáveis de estado ---
    let carrinho = [];
    let allProducts = [];

    // --- Seletores de Elementos do DOM ---
    const userInfo = document.getElementById('user-info');
    const logoutBtn = document.getElementById('logout-btn');
    const reportsLink = document.getElementById('reports-link');
    const viewStockBtn = document.getElementById('view-stock-btn');
    const managerSection = document.getElementById('manager-section');
    const managerHr = document.getElementById('manager-hr');
    const addProductForm = document.getElementById('add-product-form');
    const addStockForm = document.getElementById('add-stock-form');
    const productSelectStock = document.getElementById('product-select-stock');
    const stockSearchInput = document.getElementById('stock-search');
    const saleSearchInput = document.getElementById('sale-search');
    const saleSearchBtn = document.getElementById('sale-search-btn');
    const cartList = document.getElementById('cart-list');
    const finalizeSaleBtn = document.getElementById('finalize-sale-btn');
    const cartTotalDisplay = document.getElementById('cart-total-display');
    const analyticsSection = document.getElementById('analytics-section');
    const statFaturamento = document.getElementById('stat-faturamento');
    const statVendas = document.getElementById('stat-vendas');
    const statEstoqueBaixo = document.getElementById('stat-estoque-baixo');
    
    // --- Seletores de Modais ---
    const searchModalOverlay = document.getElementById('search-modal-overlay');
    const searchResultsList = document.getElementById('search-results-list');
    const closeSearchModalBtn = document.getElementById('close-search-modal-btn');
    const alertModal = document.getElementById('alert-modal');
    const alertModalTitle = document.getElementById('alert-modal-title');
    const alertModalMessage = document.getElementById('alert-modal-message');
    const alertOkBtn = document.getElementById('alert-ok-btn');
    const confirmModal = document.getElementById('confirm-modal');
    const confirmModalTitle = document.getElementById('confirm-modal-title');
    const confirmModalMessage = document.getElementById('confirm-modal-message');
    const confirmYesBtn = document.getElementById('confirm-yes-btn');
    const confirmNoBtn = document.getElementById('confirm-no-btn');
    const stockModal = document.getElementById('stock-modal');
    const closeStockModalBtn = document.getElementById('close-stock-modal-btn');
    const productList = document.getElementById('product-list');
    const loadProductsBtn = document.getElementById('load-products-btn');
    const actionsHeader = document.getElementById('actions-header');
    const editModalOverlay = document.getElementById('edit-modal-overlay');
    const editProductForm = document.getElementById('edit-product-form');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editProductId = document.getElementById('edit-product-id');
    const editProductName = document.getElementById('edit-product-name');
    const editProductPrice = document.getElementById('edit-product-price');
    const editProductMinStock = document.getElementById('edit-product-min-stock');

    // --- Seletores de Áudio ---
    const audioAddItem = document.getElementById('audio-add-item');
    const audioSuccess = document.getElementById('audio-success');

    // --- LÓGICA DE VISIBILIDADE ---
    userInfo.textContent = `Usuário: ${payload.username} (${payload.role})`;
    if (userRole === 'gerente') {
        reportsLink.style.display = 'inline';
        analyticsSection.style.display = 'flex';
    } else {
        managerSection.style.display = 'none';
        managerHr.style.display = 'none';
    }

    // --- FUNÇÕES DE FEEDBACK E MODAIS ---
    function playSound(audioElement) {
        if (audioElement) {
            audioElement.currentTime = 0;
            audioElement.play().catch(e => console.error("Erro ao tocar áudio:", e));
        }
    }
    function flashElement(element) {
        if (element) {
            element.classList.add('flash-success');
            setTimeout(() => {
                element.classList.remove('flash-success');
            }, 1000);
        }
    }
    function showAlert(title, message, type = 'warning') {
        alertModalTitle.textContent = title;
        alertModalMessage.textContent = message;
        alertModal.className = `modal-overlay alert-like-modal ${type}`;
        alertModal.style.display = 'flex';
        alertOkBtn.focus();
    }
    alertOkBtn.addEventListener('click', () => {
        alertModal.style.display = 'none';
    });
    function showConfirm(title, message) {
        return new Promise((resolve) => {
            confirmModalTitle.textContent = title;
            confirmModalMessage.textContent = message;
            confirmModal.style.display = 'flex';
            confirmYesBtn.onclick = () => {
                confirmModal.style.display = 'none';
                resolve(true);
            };
            confirmNoBtn.onclick = () => {
                confirmModal.style.display = 'none';
                resolve(false);
            };
        });
    }
    function openEditModal(product) {
        editProductId.value = product.id;
        editProductName.value = product.nome;
        editProductPrice.value = product.preco;
        editProductMinStock.value = product.estoque_minimo;
        editModalOverlay.style.display = 'flex';
    }
    function closeEditModal() {
        editModalOverlay.style.display = 'none';
    }
    function closeSearchModal() {
        searchModalOverlay.style.display = 'none';
        saleSearchInput.value = '';
        saleSearchInput.focus();
    }

    // --- FUNÇÕES PRINCIPAIS ---
    async function fetchDashboardStats() {
        if (userRole !== 'gerente') return;
        try {
            const response = await fetchWithAuth('/api/dashboard/stats');
            if (!response.ok) throw new Error('Falha ao buscar estatísticas');
            const result = await response.json();
            const stats = result.data;
            const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            }).format(value || 0);
            statFaturamento.textContent = formatCurrency(stats.faturamento_hoje);
            statVendas.textContent = stats.vendas_hoje;
            statEstoqueBaixo.textContent = stats.estoque_baixo;
        } catch (error) {
            console.error("Erro ao carregar estatísticas do painel:", error);
        }
    }
    async function fetchAllProducts() {
        try {
            const response = await fetchWithAuth('/api/produtos');
            if (!response.ok) throw new Error('Falha ao buscar produtos');
            const result = await response.json();
            allProducts = result.data;
            populateStockSelect(allProducts);
        } catch (error) {
            console.error('Falha ao buscar lista de produtos:', error);
        }
    }
    function populateStockSelect(productsToDisplay) {
        productSelectStock.innerHTML = '<option value="">Selecione um produto...</option>';
        productsToDisplay.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.nome} (Estoque: ${product.quantidade})`;
            productSelectStock.appendChild(option);
        });
    }
    function performSaleSearch() {
        const searchTerm = saleSearchInput.value.toLowerCase();
        if (!searchTerm) return;
        const results = allProducts.filter(p =>
            p.nome.toLowerCase().includes(searchTerm)
        );
        renderSearchResults(results);
    }
    function renderSearchResults(results) {
        searchResultsList.innerHTML = '';
        if (results.length === 0) {
            searchResultsList.innerHTML = '<p>Produto não encontrado.</p>';
        } else {
            results.forEach(product => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'search-result-item';
                itemDiv.innerHTML = `
                    <div class="info">
                        <strong>${product.nome}</strong>
                        <div class="stock">Estoque: ${product.quantidade}</div>
                    </div>
                    <div class="actions">
                        <input type="number" value="1" min="1" class="search-quantity-input">
                        <button class="add-from-search-btn">Adicionar</button>
                    </div>
                `;
                const addButton = itemDiv.querySelector('.add-from-search-btn');
                const quantityInput = itemDiv.querySelector('.search-quantity-input');
                addButton.addEventListener('click', () => {
                    const quantity = parseInt(quantityInput.value, 10);
                    if (quantity > 0) {
                        carrinho.push({
                            id: product.id,
                            nome: product.nome,
                            quantidade: quantity,
                            preco: product.preco || 0
                        });
                        playSound(audioAddItem);
                        flashElement(cartTotalDisplay.parentElement.parentElement);
                        renderizarCarrinho();
                        closeSearchModal();
                    }
                });
                searchResultsList.appendChild(itemDiv);
            });
        }
        searchModalOverlay.style.display = 'flex';
    }
    function renderizarCarrinho() {
        const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);
        let totalCarrinho = 0;
        cartList.innerHTML = '';
        if (carrinho.length === 0) {
            cartList.innerHTML = '<li>Carrinho vazio.</li>';
        } else {
            carrinho.forEach((item, index) => {
                const li = document.createElement('li');
                const itemTotal = item.preco * item.quantidade;
                totalCarrinho += itemTotal;
                li.textContent = `${item.quantidade}x ${item.nome} (${formatCurrency(item.preco)} cada) - Subtotal: ${formatCurrency(itemTotal)}`;
                const removeBtn = document.createElement('button');
                removeBtn.textContent = 'Remover';
                removeBtn.onclick = () => {
                    carrinho.splice(index, 1);
                    renderizarCarrinho();
                };
                li.appendChild(removeBtn);
                cartList.appendChild(li);
            });
            const totalLi = document.createElement('li');
            totalLi.innerHTML = `<strong>Total do Carrinho: ${formatCurrency(totalCarrinho)}</strong>`;
            cartList.appendChild(totalLi);
        }
        cartTotalDisplay.textContent = formatCurrency(totalCarrinho);
    }
    async function renderStockModal() {
        try {
            const response = await fetchWithAuth('/api/produtos');
            if (!response.ok) throw new Error('Falha ao buscar produtos');
            const result = await response.json();
            const products = result.data;
            productList.innerHTML = '';
            if (products.length === 0) {
                productList.innerHTML = '<tr><td colspan="6">Nenhum produto cadastrado.</td></tr>';
                return;
            }
            const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            }).format(value || 0);
            products.forEach(product => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${product.id}</td>
                    <td>${product.nome}</td>
                    <td>${formatCurrency(product.preco)}</td>
                    <td>${product.quantidade}</td>
                    <td>${product.estoque_minimo}</td>
                `;
                if (userRole === 'gerente') {
                    const tdActions = document.createElement('td');
                    const editBtn = document.createElement('button');
                    editBtn.textContent = 'Editar';
                    editBtn.onclick = () => openEditModal(product);
                    const deleteBtn = document.createElement('button');
                    deleteBtn.textContent = 'Remover';
                    deleteBtn.className = 'delete-btn';
                    deleteBtn.onclick = () => handleDeleteProduct(product);
                    tdActions.appendChild(editBtn);
                    tdActions.appendChild(deleteBtn);
                    tr.appendChild(tdActions);
                }
                productList.appendChild(tr);
            });
        } catch (error) {
            console.error('Falha ao buscar produtos:', error);
            productList.innerHTML = '<tr><td colspan="6">Erro ao carregar produtos.</td></tr>';
        }
    }
    async function handleDeleteProduct(product) {
        const confirmed = await showConfirm('Remover Produto',
            `Tem certeza que deseja remover o produto "${product.nome}"?`
        );
        if (confirmed) {
            try {
                const response = await fetchWithAuth(`/api/produtos/${product.id}`, {
                    method: 'DELETE'
                });
                if (!response.ok) throw new Error('Erro ao remover produto.');
                showAlert('Sucesso', 'Produto removido com sucesso!', 'success');
                renderStockModal();
            } catch (error) {
                console.error('Falha ao remover produto:', error);
                showAlert('Erro', 'Falha ao remover o produto.', 'error');
            }
        }
    }
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/index.html';
    });
    stockSearchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filtered = allProducts.filter(p =>
            p.nome.toLowerCase().includes(searchTerm)
        );
        populateStockSelect(filtered);
    });
    if (addProductForm) {
        addProductForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const newProduct = {
                nome: document.getElementById('product-name').value,
                quantidade: parseInt(document.getElementById('product-quantity').value, 10),
                preco: parseFloat(document.getElementById('product-price').value),
                estoque_minimo: parseInt(document.getElementById('product-min-stock').value, 10)
            };
            try {
                const response = await fetchWithAuth('/api/produtos', {
                    method: 'POST',
                    body: JSON.stringify(newProduct)
                });
                if (!response.ok) throw new Error('Erro ao cadastrar produto.');
                showAlert('Sucesso', 'Produto cadastrado com sucesso!', 'success');
                addProductForm.reset();
                fetchAllProducts();
                fetchDashboardStats();
            } catch (error) {
                console.error(error);
                showAlert('Erro', 'Falha ao cadastrar produto. Verifique se o nome já existe.', 'error');
            }
        });
    }
    if (addStockForm) {
        addStockForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const stockUpdate = {
                produtoId: productSelectStock.value,
                quantidadeAdicionar: parseInt(document.getElementById('stock-quantity').value, 10)
            };
            const confirmed = await showConfirm('Adicionar Estoque',
                'Confirma a entrada desta quantidade no estoque?'
            );
            if (confirmed) {
                if (!stockUpdate.produtoId) {
                    showAlert('Aviso', 'Por favor, selecione um produto.');
                    return;
                }
                try {
                    const response = await fetchWithAuth('/api/produtos/estoque', {
                        method: 'POST',
                        body: JSON.stringify(stockUpdate)
                    });
                    if (!response.ok) throw new Error('Acesso negado ou erro ao atualizar estoque.');
                    showAlert('Sucesso', 'Estoque atualizado com sucesso!', 'success');
                    addStockForm.reset();
                    stockSearchInput.value = '';
                    fetchAllProducts();
                    fetchDashboardStats();
                } catch (error) {
                    console.error(error);
                    showAlert('Erro', 'Falha ao atualizar o estoque. Apenas gerentes podem realizar esta ação.', 'error');
                }
            }
        });
    }
    saleSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSaleSearch();
        }
    });
    finalizeSaleBtn.addEventListener('click', async () => {
        if (carrinho.length === 0) {
            showAlert('Aviso', 'O carrinho está vazio.');
            return;
        }
        const confirmed = await showConfirm('Finalizar Venda',
            'Tem certeza que deseja finalizar esta venda?'
        );
        if (confirmed) {
            try {
                const response = await fetchWithAuth('/api/vendas', {
                    method: 'POST',
                    body: JSON.stringify({ itens: carrinho })
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || 'Erro desconhecido.');
                playSound(audioSuccess);
                showAlert('Sucesso', 'Venda finalizada com sucesso!', 'success');
                carrinho = [];
                renderizarCarrinho();
                fetchAllProducts();
                fetchDashboardStats();
            } catch (error) {
                console.error('Erro ao finalizar venda:', error);
                showAlert('Erro', `Falha ao finalizar a venda: ${error.message}`, 'error');
            }
        }
    });
    editProductForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const confirmed = await showConfirm('Salvar Alterações',
            'Tem certeza que deseja salvar as alterações?'
        );
        if (confirmed) {
            const id = editProductId.value;
            const updatedProduct = {
                nome: editProductName.value,
                preco: parseFloat(editProductPrice.value),
                estoque_minimo: parseInt(editProductMinStock.value, 10)
            };
            try {
                const response = await fetchWithAuth(`/api/produtos/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(updatedProduct)
                });
                if (!response.ok) throw new Error('Erro ao atualizar produto.');
                showAlert('Sucesso', 'Produto atualizado com sucesso!', 'success');
                closeEditModal();
                renderStockModal();
            } catch (error) {
                console.error('Falha ao atualizar produto:', error);
                showAlert('Erro', 'Falha ao atualizar produto.', 'error');
            }
        }
    });

    // --- INICIALIZAÇÃO ---
    fetchAllProducts();
    renderizarCarrinho();
    fetchDashboardStats();
});