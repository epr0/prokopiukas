// ============================================
// PROKOPIUKAS - Biudžeto planuotojas
// Application Logic
// ============================================

// ============================================
// JSONBIN.IO CONFIGURATION
// ============================================
// 1. Go to https://jsonbin.io and create a free account
// 2. Go to API Keys and copy your X-Master-Key
// 3. Create a new bin with initial content: {"expenses": []}
// 4. Copy the Bin ID from the URL
// 5. Paste both values below:

const JSONBIN_CONFIG = {
    BIN_ID: '6939753dd0ea881f401f8d11',           // Paste your Bin ID here (e.g., '6758abc123def456')
    API_KEY: '$2a$10$3yJNuihaVxeT5S6mqfozheg1P3x/urmgtyohfkcBbe60l7emS8Gxu',          // Paste your X-Master-Key here
    ENABLED: true        // Set to true after adding your keys above
};

// ============================================

// Budget period
const BUDGET_START = new Date('2025-12-10');
const BUDGET_END = new Date('2026-01-10');

// Users
const USERS = {
    'edvinas': { password: 'taupom123', name: 'Edvinas', avatar: 'E' },
    'sandra': { password: 'taupom123', name: 'Sandra', avatar: 'S' }
};

// Budget categories with allowances
const CATEGORIES = [
    { id: 'maistas', name: 'Maistas / Alco / Cig', allowance: 1000, icon: '🛒' },
    { id: 'kuras', name: 'Kuras', allowance: 60, icon: '⛽' },
    { id: 'pietus_s', name: 'Pietus S', allowance: 50, icon: '🍽️' },
    { id: 'nagai_s', name: 'Nagai S', allowance: 30, icon: '💅' },
    { id: 'padeklas', name: 'Padeklas', allowance: 40, icon: '🎁' },
    { id: 'plaukai_s', name: 'Plaukai S', allowance: 15, icon: '💇' },
    { id: 'higiena_e', name: 'Higiena E', allowance: 10, icon: '🧴' },
    { id: 'kazinke_e', name: 'Kazinke E', allowance: 10, icon: '🎰' },
    { id: 'zara_s', name: 'Zara S', allowance: 100, icon: '👗' },
    { id: 'dovanos_e', name: 'Dovanos E', allowance: 100, icon: '🎁' },
    { id: 'dovanos_vaikam', name: 'Dovanos Vaikam', allowance: 60, icon: '🧸' },
    { id: 'dovana_s_darbui', name: 'Dovana S Darbui', allowance: 10, icon: '💼' },
    { id: 'neplanuotos_dovanos', name: 'Neplanuotos Dovanos', allowance: 30, icon: '🎀' },
    { id: 'naujakas', name: 'Naujakas', allowance: 150, icon: '🏠' },
    { id: 'kavines', name: 'Kavinės', allowance: 40, icon: '☕' },
    { id: 'tinklinis_e', name: 'Tinklinis E', allowance: 60, icon: '🏐' },
    { id: 'dvaras', name: 'Dvaras', allowance: 50, icon: '🏰' },
    { id: 'sandros_tel', name: 'Sandros tel sask', allowance: 17, icon: '📱' },
    { id: 'tortas', name: 'Tortas', allowance: 50, icon: '🎂' },
    { id: 'geles_agnei', name: 'Gėlės Agnei', allowance: 20, icon: '💐' },
    { id: 'kirpykla_e', name: 'Kirpykla E', allowance: 25, icon: '✂️' },
    { id: 'kelto_bilietai', name: 'Kelto Bilietai', allowance: 150, icon: '🚢' },
    { id: 'komunalai', name: 'Komunalai', allowance: 200, icon: '🏢' },
    { id: 'taksas', name: 'Taksas', allowance: 25, icon: '🐕' },
    { id: 'investavimas', name: 'Investavimas', allowance: 300, icon: '📈' },
    { id: 'darzelis', name: 'Darželis', allowance: 320, icon: '👶' },
    { id: 'plovykla', name: 'Plovykla', allowance: 35, icon: '🚗' },
    { id: 'aukletojom', name: 'Auklėtojom', allowance: 20, icon: '👩‍🏫' },
    { id: 'restoranas', name: 'Restoranas', allowance: 200, icon: '🍴' }
];

// Calculate total budget
const TOTAL_BUDGET = CATEGORIES.reduce((sum, cat) => sum + cat.allowance, 0);

// Application State
let currentUser = null;
let expenses = [];
let currentSort = 'default';
let currentSearch = '';

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    checkAuth();
    setupEventListeners();
});

async function loadData() {
    // Try JSONbin.io first if configured
    if (JSONBIN_CONFIG.ENABLED && JSONBIN_CONFIG.BIN_ID && JSONBIN_CONFIG.API_KEY) {
        try {
            showLoadingIndicator('Kraunami duomenys...');
            const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_CONFIG.BIN_ID}/latest`, {
                headers: {
                    'X-Master-Key': JSONBIN_CONFIG.API_KEY
                }
            });
            if (response.ok) {
                const data = await response.json();
                expenses = data.record?.expenses || [];
                console.log('✅ Data loaded from JSONbin.io');
                hideLoadingIndicator();
                return;
            }
        } catch (error) {
            console.error('JSONbin.io load error:', error);
        }
        hideLoadingIndicator();
    }
    
    // Try local server
    try {
        const response = await fetch('/api/data');
        if (response.ok) {
            const data = await response.json();
            expenses = data.expenses || [];
            console.log('✅ Data loaded from local server');
            return;
        }
    } catch (error) {
        console.log('Local server not available');
    }
    
    // Fallback to localStorage
    const savedExpenses = localStorage.getItem('family_budget_expenses');
    if (savedExpenses) {
        expenses = JSON.parse(savedExpenses);
        console.log('✅ Data loaded from localStorage');
    }
}

async function saveData() {
    // Always save to localStorage as backup
    localStorage.setItem('family_budget_expenses', JSON.stringify(expenses));
    
    // Try JSONbin.io first if configured
    if (JSONBIN_CONFIG.ENABLED && JSONBIN_CONFIG.BIN_ID && JSONBIN_CONFIG.API_KEY) {
        try {
            console.log('📤 Saving to JSONbin.io...', { expenses: expenses.length + ' items' });
            const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_CONFIG.BIN_ID}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Master-Key': JSONBIN_CONFIG.API_KEY
                },
                body: JSON.stringify({ expenses })
            });
            
            const responseData = await response.json();
            
            if (response.ok) {
                console.log('✅ Data saved to JSONbin.io', responseData);
                return;
            } else {
                console.error('❌ JSONbin.io error response:', response.status, responseData);
                showErrorToast('Klaida: ' + (responseData.message || response.status));
            }
        } catch (error) {
            console.error('❌ JSONbin.io save error:', error);
            showErrorToast('Nepavyko išsaugoti į debesį');
        }
    }
    
    // Try local server
    try {
        const response = await fetch('/api/data', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ expenses })
        });
        if (response.ok) {
            console.log('✅ Data saved to local server');
            return;
        }
    } catch (error) {
        console.log('Local server not available, data saved to localStorage');
    }
}

function checkAuth() {
    const savedUser = localStorage.getItem('family_budget_user');
    if (savedUser && USERS[savedUser]) {
        currentUser = savedUser;
        showDashboard();
    } else {
        showLogin();
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    
    // Logout button
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
    
    // Modal close
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('expense-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('expense-modal')) {
            closeModal();
        }
    });
    
    // Expense form
    document.getElementById('expense-form').addEventListener('submit', handleAddExpense);
    
    // Report button
    document.getElementById('btn-report').addEventListener('click', openReportModal);
    
    // Report modal close
    document.getElementById('report-modal-close').addEventListener('click', closeReportModal);
    document.getElementById('report-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('report-modal')) {
            closeReportModal();
        }
    });
    
    // Report filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderReport(e.target.dataset.filter);
        });
    });
    
    // Category sort buttons
    document.querySelectorAll('.sort-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentSort = e.target.dataset.sort;
            renderCategories();
        });
    });
    
    // Category search
    document.getElementById('category-search').addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase().trim();
        renderCategories();
    });
    
    // Export/Import buttons
    document.getElementById('btn-export').addEventListener('click', exportData);
    document.getElementById('btn-import').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', importData);
    
    // Edit modal
    document.getElementById('edit-modal-close').addEventListener('click', closeEditModal);
    document.getElementById('edit-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('edit-modal')) {
            closeEditModal();
        }
    });
    document.getElementById('edit-expense-form').addEventListener('submit', handleSaveExpense);
    document.getElementById('btn-delete-expense').addEventListener('click', handleDeleteExpense);
    
    // Compare modal
    document.getElementById('btn-compare').addEventListener('click', openCompareModal);
    document.getElementById('compare-modal-close').addEventListener('click', closeCompareModal);
    document.getElementById('compare-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('compare-modal')) {
            closeCompareModal();
        }
    });
}

// ============================================
// AUTHENTICATION
// ============================================

function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.toLowerCase().trim();
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');
    
    if (USERS[username] && USERS[username].password === password) {
        currentUser = username;
        localStorage.setItem('family_budget_user', username);
        showDashboard();
        errorEl.textContent = '';
    } else {
        errorEl.textContent = 'Neteisingas vartotojas arba slaptažodis';
        document.getElementById('login-form').classList.add('shake');
        setTimeout(() => {
            document.getElementById('login-form').classList.remove('shake');
        }, 500);
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('family_budget_user');
    showLogin();
}

// ============================================
// PAGE NAVIGATION
// ============================================

function showLogin() {
    document.getElementById('login-page').classList.add('active');
    document.getElementById('dashboard-page').classList.remove('active');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

function showDashboard() {
    document.getElementById('login-page').classList.remove('active');
    document.getElementById('dashboard-page').classList.add('active');
    
    // Update user info
    const user = USERS[currentUser];
    document.getElementById('user-avatar').textContent = user.avatar;
    document.getElementById('user-name').textContent = user.name;
    
    renderDashboard();
}

// ============================================
// DASHBOARD RENDERING
// ============================================

function renderDashboard() {
    updateSummary();
    renderCategories();
    renderTransactions();
}

function updateSummary() {
    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = TOTAL_BUDGET - totalSpent;
    const percentUsed = (totalSpent / TOTAL_BUDGET) * 100;
    
    // Calculate days remaining
    const today = new Date();
    const daysRemaining = Math.max(0, Math.ceil((BUDGET_END - today) / (1000 * 60 * 60 * 24)));
    
    document.getElementById('total-budget').textContent = `${TOTAL_BUDGET} €`;
    document.getElementById('total-spent').textContent = `${totalSpent.toFixed(2)} €`;
    document.getElementById('total-remaining').textContent = `${remaining.toFixed(2)} €`;
    document.getElementById('days-remaining').textContent = daysRemaining;
    
    // Update progress bar
    document.getElementById('progress-percent').textContent = `${percentUsed.toFixed(1)}%`;
    document.getElementById('progress-fill').style.width = `${Math.min(percentUsed, 100)}%`;
    
    // Update progress bar color based on usage
    const progressFill = document.getElementById('progress-fill');
    if (percentUsed > 100) {
        progressFill.style.background = 'var(--danger)';
    } else if (percentUsed > 80) {
        progressFill.style.background = 'linear-gradient(90deg, var(--warning), var(--danger))';
    } else {
        progressFill.style.background = 'linear-gradient(90deg, var(--success), var(--primary))';
    }
}

function renderCategories() {
    const grid = document.getElementById('categories-grid');
    grid.innerHTML = '';
    
    // Calculate spent for each category
    let categoriesWithData = CATEGORIES.map(category => {
        const categoryExpenses = expenses.filter(exp => exp.categoryId === category.id);
        const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        const remaining = category.allowance - spent;
        const percentUsed = (spent / category.allowance) * 100;
        return { ...category, spent, remaining, percentUsed };
    });
    
    // Filter by search
    if (currentSearch) {
        categoriesWithData = categoriesWithData.filter(cat => 
            cat.name.toLowerCase().includes(currentSearch)
        );
    }
    
    // Sort categories
    switch (currentSort) {
        case 'spent-high':
            categoriesWithData.sort((a, b) => b.spent - a.spent);
            break;
        case 'spent-low':
            categoriesWithData.sort((a, b) => a.spent - b.spent);
            break;
        case 'remaining-low':
            categoriesWithData.sort((a, b) => a.remaining - b.remaining);
            break;
        default:
            // Keep original order
            break;
    }
    
    if (categoriesWithData.length === 0) {
        grid.innerHTML = '<div class="no-categories-found">Kategorijų nerasta pagal paiešką</div>';
        return;
    }
    
    categoriesWithData.forEach(category => {
        let progressClass = 'good';
        if (category.percentUsed >= 100) progressClass = 'danger';
        else if (category.percentUsed >= 75) progressClass = 'warning';
        
        const card = document.createElement('div');
        card.className = 'category-card';
        card.onclick = () => openCategoryModal(category.id);
        
        card.innerHTML = `
            <div class="category-header">
                <span class="category-name">${category.icon} ${category.name}</span>
                <span class="category-allowance">${category.allowance} €</span>
            </div>
            <div class="category-progress">
                <div class="category-progress-fill ${progressClass}" style="width: ${Math.min(category.percentUsed, 100)}%"></div>
            </div>
            <div class="category-stats">
                <span class="category-spent">Išleista: ${category.spent.toFixed(2)} €</span>
                <span class="category-remaining ${category.remaining >= 0 ? 'positive' : 'negative'}">
                    ${category.remaining >= 0 ? 'Liko' : 'Viršyta'}: ${Math.abs(category.remaining).toFixed(2)} €
                </span>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

function renderTransactions() {
    const list = document.getElementById('transactions-list');
    
    if (expenses.length === 0) {
        list.innerHTML = `
            <div class="no-transactions">
                <span>📝</span>
                <p>Dar nėra išlaidų. Paspauskite ant kategorijos, kad pridėtumėte.</p>
            </div>
        `;
        return;
    }
    
    // Sort by date, newest first
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    list.innerHTML = sortedExpenses.slice(0, 20).map(exp => {
        const category = CATEGORIES.find(c => c.id === exp.categoryId);
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString('lt-LT', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="transaction-item">
                <div class="transaction-left">
                    <div class="transaction-user ${exp.user}">${USERS[exp.user].avatar}</div>
                    <div class="transaction-details">
                        <div class="transaction-category">${category?.icon || ''} ${category?.name || exp.categoryId}</div>
                        ${exp.comment ? `<div class="transaction-comment">${exp.comment}</div>` : ''}
                    </div>
                </div>
                <button class="transaction-edit-btn" onclick="openEditModal('${exp.id}')" title="Redaguoti">✏️</button>
                <div class="transaction-right">
                    <div class="transaction-amount">-${exp.amount.toFixed(2)} €</div>
                    <div class="transaction-date">${dateStr}</div>
                </div>
            </div>
        `;
    }).join('');
}

// ============================================
// MODAL
// ============================================

function openCategoryModal(categoryId) {
    const category = CATEGORIES.find(c => c.id === categoryId);
    if (!category) return;
    
    const categoryExpenses = expenses.filter(exp => exp.categoryId === categoryId);
    const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = category.allowance - spent;
    
    document.getElementById('modal-category-title').textContent = `${category.icon} ${category.name}`;
    document.getElementById('modal-category-remaining').textContent = `${remaining.toFixed(2)} €`;
    document.getElementById('expense-category').value = categoryId;
    document.getElementById('expense-amount').value = '';
    document.getElementById('expense-comment').value = '';
    
    // Render category transactions
    renderCategoryTransactions(categoryId);
    
    document.getElementById('expense-modal').classList.add('active');
    document.getElementById('expense-amount').focus();
}

function renderCategoryTransactions(categoryId) {
    const container = document.getElementById('category-transactions');
    const categoryExpenses = expenses
        .filter(exp => exp.categoryId === categoryId)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (categoryExpenses.length === 0) {
        container.innerHTML = '<div class="no-category-transactions">Šioje kategorijoje dar nėra išlaidų</div>';
        return;
    }
    
    container.innerHTML = categoryExpenses.map(exp => {
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString('lt-LT', { month: 'short', day: 'numeric' });
        
        return `
            <div class="category-transaction-item">
                <div class="category-transaction-left">
                    <div class="category-transaction-user ${exp.user}">${USERS[exp.user].avatar}</div>
                    <span class="category-transaction-comment">${exp.comment || dateStr}</span>
                </div>
                <button class="category-transaction-edit" onclick="openEditModal('${exp.id}')" title="Redaguoti">✏️</button>
                <span class="category-transaction-amount">-${exp.amount.toFixed(2)} €</span>
            </div>
        `;
    }).join('');
}

function closeModal() {
    document.getElementById('expense-modal').classList.remove('active');
}

// ============================================
// EXPENSE HANDLING
// ============================================

async function handleAddExpense(e) {
    e.preventDefault();
    
    const categoryId = document.getElementById('expense-category').value;
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const comment = document.getElementById('expense-comment').value.trim();
    
    if (!categoryId || isNaN(amount) || amount <= 0) {
        return;
    }
    
    const expense = {
        id: Date.now().toString(),
        categoryId: categoryId,
        amount: amount,
        comment: comment,
        user: currentUser,
        date: new Date().toISOString()
    };
    
    expenses.push(expense);
    await saveData();
    
    // Update UI
    renderDashboard();
    
    // Update modal
    const category = CATEGORIES.find(c => c.id === categoryId);
    const categoryExpenses = expenses.filter(exp => exp.categoryId === categoryId);
    const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = category.allowance - spent;
    
    document.getElementById('modal-category-remaining').textContent = `${remaining.toFixed(2)} €`;
    document.getElementById('expense-amount').value = '';
    document.getElementById('expense-comment').value = '';
    
    renderCategoryTransactions(categoryId);
    
    // Show success feedback
    showSuccessToast('Išlaida pridėta!');
}

// ============================================
// REPORT
// ============================================

let currentReportFilter = 'all';

function openReportModal() {
    document.getElementById('report-modal').classList.add('active');
    currentReportFilter = 'all';
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');
    renderReport('all');
}

function closeReportModal() {
    document.getElementById('report-modal').classList.remove('active');
}

function renderReport(filter = 'all') {
    currentReportFilter = filter;
    
    // Filter expenses
    const filteredExpenses = filter === 'all' 
        ? expenses 
        : expenses.filter(exp => exp.user === filter);
    
    // Calculate totals
    const totalSpent = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = TOTAL_BUDGET - totalSpent;
    
    // Update summary
    document.getElementById('report-budget').textContent = `${TOTAL_BUDGET} €`;
    document.getElementById('report-spent').textContent = `${totalSpent.toFixed(2)} €`;
    document.getElementById('report-remaining').textContent = `${remaining.toFixed(2)} €`;
    
    // Color the remaining based on positive/negative
    const remainingEl = document.getElementById('report-remaining');
    remainingEl.classList.remove('report-spent', 'report-remaining');
    remainingEl.classList.add(remaining >= 0 ? 'report-remaining' : 'report-spent');
    
    // Render categories breakdown
    renderReportCategories(filteredExpenses);
    
    // Render expenses table
    renderReportTable(filteredExpenses);
}

function renderReportCategories(filteredExpenses) {
    const container = document.getElementById('report-categories');
    
    const categoryData = CATEGORIES.map(category => {
        const categoryExpenses = filteredExpenses.filter(exp => exp.categoryId === category.id);
        const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        return {
            ...category,
            spent,
            remaining: category.allowance - spent
        };
    }).filter(cat => cat.spent > 0) // Only show categories with expenses
      .sort((a, b) => b.spent - a.spent); // Sort by most spent
    
    if (categoryData.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">Nėra išlaidų pagal pasirinktą filtrą</p>';
        return;
    }
    
    container.innerHTML = categoryData.map(cat => `
        <div class="report-category-item ${cat.remaining < 0 ? 'over-budget' : ''}">
            <span class="report-category-name">${cat.icon} ${cat.name}</span>
            <div class="report-category-stats">
                <div class="report-category-spent">${cat.spent.toFixed(2)} €</div>
                <div class="report-category-allowance">iš ${cat.allowance} €</div>
            </div>
        </div>
    `).join('');
}

function renderReportTable(filteredExpenses) {
    const tbody = document.getElementById('report-table-body');
    const noExpenses = document.getElementById('no-expenses-report');
    
    if (filteredExpenses.length === 0) {
        tbody.innerHTML = '';
        noExpenses.style.display = 'block';
        return;
    }
    
    noExpenses.style.display = 'none';
    
    // Sort by date, newest first
    const sortedExpenses = [...filteredExpenses].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    tbody.innerHTML = sortedExpenses.map(exp => {
        const category = CATEGORIES.find(c => c.id === exp.categoryId);
        const date = new Date(exp.date);
        const dateStr = date.toLocaleDateString('lt-LT', { 
            year: 'numeric',
            month: '2-digit', 
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        const user = USERS[exp.user];
        
        return `
            <tr>
                <td>${dateStr}</td>
                <td>${category?.icon || ''} ${category?.name || exp.categoryId}</td>
                <td class="amount-cell">${exp.amount.toFixed(2)} €</td>
                <td><span class="user-badge ${exp.user}">${user?.name || exp.user}</span></td>
                <td class="comment-cell">${exp.comment || '-'}</td>
            </tr>
        `;
    }).join('');
}

// ============================================
// UTILITIES
// ============================================

function showSuccessToast(message) {
    showToast(message, 'success');
}

function showErrorToast(message) {
    showToast(message, 'error');
}

function showToast(message, type = 'success') {
    const bgColor = type === 'success' 
        ? 'linear-gradient(135deg, #10b981, #059669)'
        : 'linear-gradient(135deg, #ef4444, #dc2626)';
    
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${bgColor};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 2000;
        animation: slideUp 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

function showLoadingIndicator(message) {
    let loader = document.getElementById('loading-indicator');
    if (!loader) {
        loader = document.createElement('div');
        loader.id = 'loading-indicator';
        loader.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(255,255,255,0.9);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 3000;
        `;
        document.body.appendChild(loader);
    }
    loader.innerHTML = `
        <div style="font-size: 48px; animation: bounce 1s infinite;">🐷</div>
        <p style="margin-top: 16px; font-weight: 600; color: #1e293b;">${message}</p>
    `;
    loader.style.display = 'flex';
}

function hideLoadingIndicator() {
    const loader = document.getElementById('loading-indicator');
    if (loader) {
        loader.style.display = 'none';
    }
}

// ============================================
// EXPORT / IMPORT
// ============================================

function exportData() {
    const data = {
        expenses: expenses,
        exportedAt: new Date().toISOString(),
        exportedBy: currentUser
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `seimos-biudzetas-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showSuccessToast('Duomenys eksportuoti!');
}

async function importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        if (!data.expenses || !Array.isArray(data.expenses)) {
            throw new Error('Invalid format');
        }
        
        // Confirm import
        const confirmImport = confirm(
            `Importuoti ${data.expenses.length} įrašų?\n\n` +
            `⚠️ Tai pakeis visus esamus duomenis!\n\n` +
            (data.exportedAt ? `Eksportuota: ${new Date(data.exportedAt).toLocaleString('lt-LT')}` : '')
        );
        
        if (confirmImport) {
            expenses = data.expenses;
            await saveData();
            renderDashboard();
            showSuccessToast('Duomenys importuoti!');
        }
    } catch (error) {
        showErrorToast('Klaida: netinkamas failo formatas');
        console.error('Import error:', error);
    }
    
    // Reset file input
    e.target.value = '';
}

// ============================================
// EDIT / DELETE EXPENSES
// ============================================

let currentEditExpenseId = null;
let currentEditCategoryId = null;

function openEditModal(expenseId) {
    const expense = expenses.find(e => e.id === expenseId);
    if (!expense) return;
    
    currentEditExpenseId = expenseId;
    currentEditCategoryId = expense.categoryId;
    
    const category = CATEGORIES.find(c => c.id === expense.categoryId);
    
    document.getElementById('edit-expense-amount').value = expense.amount;
    document.getElementById('edit-expense-comment').value = expense.comment || '';
    document.getElementById('edit-expense-id').value = expenseId;
    
    document.getElementById('edit-modal').classList.add('active');
    document.getElementById('edit-expense-amount').focus();
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.remove('active');
    currentEditExpenseId = null;
    currentEditCategoryId = null;
}

async function handleSaveExpense(e) {
    e.preventDefault();
    
    const expenseId = document.getElementById('edit-expense-id').value;
    const newAmount = parseFloat(document.getElementById('edit-expense-amount').value);
    const newComment = document.getElementById('edit-expense-comment').value.trim();
    
    if (!expenseId || isNaN(newAmount) || newAmount <= 0) {
        showErrorToast('Netinkama suma');
        return;
    }
    
    // Find and update the expense
    const expenseIndex = expenses.findIndex(e => e.id === expenseId);
    if (expenseIndex === -1) {
        showErrorToast('Išlaida nerasta');
        return;
    }
    
    expenses[expenseIndex].amount = newAmount;
    expenses[expenseIndex].comment = newComment;
    expenses[expenseIndex].updatedAt = new Date().toISOString();
    expenses[expenseIndex].updatedBy = currentUser;
    
    await saveData();
    renderDashboard();
    
    // Update category modal if open
    if (currentEditCategoryId) {
        renderCategoryTransactions(currentEditCategoryId);
        // Update remaining in category modal
        const category = CATEGORIES.find(c => c.id === currentEditCategoryId);
        if (category) {
            const categoryExpenses = expenses.filter(exp => exp.categoryId === currentEditCategoryId);
            const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
            const remaining = category.allowance - spent;
            const remainingEl = document.getElementById('modal-category-remaining');
            if (remainingEl) {
                remainingEl.textContent = `${remaining.toFixed(2)} €`;
            }
        }
    }
    
    closeEditModal();
    showSuccessToast('Išlaida atnaujinta!');
}

async function handleDeleteExpense() {
    const expenseId = document.getElementById('edit-expense-id').value;
    
    const expense = expenses.find(e => e.id === expenseId);
    if (!expense) {
        showErrorToast('Išlaida nerasta');
        return;
    }
    
    const category = CATEGORIES.find(c => c.id === expense.categoryId);
    const confirmDelete = confirm(
        `Ar tikrai norite ištrinti šią išlaidą?\n\n` +
        `Kategorija: ${category?.name || expense.categoryId}\n` +
        `Suma: ${expense.amount.toFixed(2)} €\n` +
        `Komentaras: ${expense.comment || '-'}`
    );
    
    if (!confirmDelete) return;
    
    // Remove the expense
    expenses = expenses.filter(e => e.id !== expenseId);
    
    await saveData();
    renderDashboard();
    
    // Update category modal if open
    if (currentEditCategoryId) {
        renderCategoryTransactions(currentEditCategoryId);
        const cat = CATEGORIES.find(c => c.id === currentEditCategoryId);
        if (cat) {
            const categoryExpenses = expenses.filter(exp => exp.categoryId === currentEditCategoryId);
            const spent = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
            const remaining = cat.allowance - spent;
            const remainingEl = document.getElementById('modal-category-remaining');
            if (remainingEl) {
                remainingEl.textContent = `${remaining.toFixed(2)} €`;
            }
        }
    }
    
    closeEditModal();
    showSuccessToast('Išlaida ištrinta!');
}

// ============================================
// COMPARE USERS
// ============================================

function openCompareModal() {
    document.getElementById('compare-modal').classList.add('active');
    renderComparison();
}

function closeCompareModal() {
    document.getElementById('compare-modal').classList.remove('active');
}

function renderComparison() {
    // Calculate totals for each user
    const edvinasExpenses = expenses.filter(e => e.user === 'edvinas');
    const sandraExpenses = expenses.filter(e => e.user === 'sandra');
    
    const edvinasTotal = edvinasExpenses.reduce((sum, e) => sum + e.amount, 0);
    const sandraTotal = sandraExpenses.reduce((sum, e) => sum + e.amount, 0);
    const grandTotal = edvinasTotal + sandraTotal;
    
    // Update summary cards
    document.getElementById('compare-edvinas-total').textContent = `${edvinasTotal.toFixed(2)} €`;
    document.getElementById('compare-edvinas-count').textContent = `${edvinasExpenses.length} išlaidų`;
    document.getElementById('compare-sandra-total').textContent = `${sandraTotal.toFixed(2)} €`;
    document.getElementById('compare-sandra-count').textContent = `${sandraExpenses.length} išlaidų`;
    
    // Update overall bar
    const edvinasPercent = grandTotal > 0 ? (edvinasTotal / grandTotal) * 100 : 50;
    const sandraPercent = grandTotal > 0 ? (sandraTotal / grandTotal) * 100 : 50;
    
    const edvinasBar = document.getElementById('compare-bar-edvinas');
    const sandraBar = document.getElementById('compare-bar-sandra');
    
    edvinasBar.style.width = `${edvinasPercent}%`;
    sandraBar.style.width = `${sandraPercent}%`;
    
    edvinasBar.textContent = edvinasPercent > 15 ? `${edvinasTotal.toFixed(0)} €` : '';
    sandraBar.textContent = sandraPercent > 15 ? `${sandraTotal.toFixed(0)} €` : '';
    
    // Render category breakdown
    renderCategoryComparison(edvinasExpenses, sandraExpenses);
}

function renderCategoryComparison(edvinasExpenses, sandraExpenses) {
    const container = document.getElementById('compare-categories-list');
    
    // Calculate per-category totals
    const categoryData = CATEGORIES.map(category => {
        const edvinasAmount = edvinasExpenses
            .filter(e => e.categoryId === category.id)
            .reduce((sum, e) => sum + e.amount, 0);
        const sandraAmount = sandraExpenses
            .filter(e => e.categoryId === category.id)
            .reduce((sum, e) => sum + e.amount, 0);
        const total = edvinasAmount + sandraAmount;
        
        return {
            ...category,
            edvinasAmount,
            sandraAmount,
            total
        };
    }).filter(cat => cat.total > 0) // Only show categories with expenses
      .sort((a, b) => b.total - a.total); // Sort by total spent
    
    if (categoryData.length === 0) {
        container.innerHTML = `
            <div class="compare-no-data">
                <span style="font-size: 48px;">📊</span>
                <p>Dar nėra išlaidų palyginimui</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = categoryData.map(cat => {
        const edvinasPercent = cat.total > 0 ? (cat.edvinasAmount / cat.total) * 100 : 0;
        const sandraPercent = cat.total > 0 ? (cat.sandraAmount / cat.total) * 100 : 0;
        
        return `
            <div class="compare-category-item">
                <div class="compare-category-header">
                    <span class="compare-category-name">${cat.icon} ${cat.name}</span>
                    <span class="compare-category-total">Iš viso: ${cat.total.toFixed(2)} €</span>
                </div>
                <div class="compare-category-bar">
                    ${cat.edvinasAmount > 0 ? `
                        <div class="compare-category-bar-fill edvinas" style="width: ${edvinasPercent}%">
                            ${edvinasPercent > 20 ? `E: ${cat.edvinasAmount.toFixed(0)}€` : ''}
                        </div>
                    ` : ''}
                    ${cat.sandraAmount > 0 ? `
                        <div class="compare-category-bar-fill sandra" style="width: ${sandraPercent}%">
                            ${sandraPercent > 20 ? `S: ${cat.sandraAmount.toFixed(0)}€` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(-50%) translateY(0); }
        to { opacity: 0; transform: translateX(-50%) translateY(20px); }
    }
    
    .shake {
        animation: shake 0.5s ease;
    }
    
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-10px); }
        75% { transform: translateX(10px); }
    }
`;
document.head.appendChild(style);

