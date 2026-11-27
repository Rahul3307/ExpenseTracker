// ============================================================
// EXPENSE TRACKER — FRONTEND SPA
// Every comment explains WHAT a block does and WHY it exists.
// ============================================================


// ---- STATE --------------------------------------------------
// A single object that holds the entire runtime state of the app.
// When state changes, we call render() to re-draw the UI.
const state = {
    page: 'login',      // Which view to show: 'login' | 'register' | 'dashboard' | 'expenses' | 'income'
    user: null,         // Username string of the logged-in user (shown in navbar)
    expenses: [],       // Array of expense objects fetched from GET /api/expenses
    incomes: [],        // Array of income objects fetched from GET /api/income
    stats: null,        // Object { TotalIncome, TotalExpenses, Balance } from GET /api/stats
    editingId: null,    // The _id of the expense currently being edited (null when not editing)
};


// ---- API HELPER ----------------------------------------------
// A single fetch wrapper so every network call shares the same config:
//   - method: 'GET' | 'POST' | 'PUT' | 'DELETE'
//   - path: the URL e.g. '/api/expenses'
//   - body: optional JS object (auto-serialised to JSON)
//
// credentials:'include' is CRITICAL — it tells the browser to send
// the JWT cookie with every request so the server can authenticate us.
//
// Returns { ok: bool, status: number, data: parsed-JSON }.
async function api(method, path, body = null) {
    const opts = {
        method,
        credentials: 'include',                        // Send cookies with every request
        headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);        // Attach JSON body when provided

    try {
        const res = await fetch(path, opts);
        const data = await res.json();                 // Parse the JSON response
        return { ok: res.ok, status: res.status, data };
    } catch (e) {
        // Network failure (server down, no internet, etc.)
        return { ok: false, status: 0, data: { message: 'Network error — is the server running?' } };
    }
}


// ---- ROUTER --------------------------------------------------
// navigate(page) updates state.page and calls render().
// It is the ONLY function that changes what the user sees.
function navigate(page) {
    state.page = page;
    render();
}

// render() reads state.page and injects the correct HTML into #app.
// Auth pages (login/register) get a plain screen (no navbar).
// App pages (dashboard, expenses, add-income) get navbar + main content.
function render() {
    const app = document.getElementById('app');

    // ---- Auth pages (no navbar needed) ----
    if (state.page === 'login') {
        app.innerHTML = loginTemplate();   // Replace entire #app with the login card
        bindLoginEvents();                 // Attach submit + link listeners
        return;
    }
    if (state.page === 'register') {
        app.innerHTML = registerTemplate();
        bindRegisterEvents();
        return;
    }

    // ---- Authenticated pages: navbar on top + page-specific content below ----
    app.innerHTML = navbarTemplate()
        + '<main class="main-content">'
        + pageContent()                   // Returns HTML for whichever page is active
        + '</main>';

    bindNavEvents();     // Attach navbar button listeners
    bindPageEvents();    // Attach page-specific form/button listeners
}

// pageContent() is a switch that delegates to the right template function.
function pageContent() {
    switch (state.page) {
        case 'dashboard': return dashboardTemplate();
        case 'expenses':  return expensesTemplate();
        case 'income':    return incomeTemplate();
        default: return '';
    }
}


// ============================================================
//  TEMPLATES — Pure functions that return HTML strings.
//  They read from `state` but never modify it.
// ============================================================

// ---- NAVBAR TEMPLATE ----------------------------------------
// Renders the sticky top bar with:
//   - brand name on the left
//   - page-nav buttons in the middle (active class highlights current page)
//   - username + Logout button on the right
function navbarTemplate() {
    return `
        <nav class="navbar">
            <span class="nav-brand">ExpenseTracker</span>

            <div class="nav-links">
                <button class="nav-btn ${state.page === 'dashboard' ? 'active' : ''}" data-nav="dashboard">📊 Dashboard</button>
                <button class="nav-btn ${state.page === 'expenses'  ? 'active' : ''}" data-nav="expenses">📋 Expenses</button>
                <button class="nav-btn ${state.page === 'income'    ? 'active' : ''}" data-nav="income">💵 Income</button>
            </div>

            <div class="nav-user">
                <span class="username-badge">👤 ${escHtml(state.user || '')}</span>
                <button class="btn btn-logout" id="logout-btn">Logout</button>
            </div>
        </nav>
    `;
}

// ---- LOGIN TEMPLATE -----------------------------------------
// A centered card with:
//   - username-or-email input
//   - password input
//   - error message area (hidden until a request fails)
//   - submit button
//   - link to go to Register
function loginTemplate() {
    return `
        <div class="auth-container">
            <div class="auth-card">
                <h1 class="auth-title">ExpenseTracker</h1>
                <p class="auth-subtitle">Track your money, master your life</p>

                <form id="login-form" class="auth-form" autocomplete="on">
                    <div class="form-group">
                        <label class="form-label" for="login-identifier">Username or Email</label>
                        <input type="text" id="login-identifier" class="form-input"
                               placeholder="Enter username or email" required autocomplete="username" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="login-password">Password</label>
                        <input type="password" id="login-password" class="form-input"
                               placeholder="Enter your password" required autocomplete="current-password" />
                    </div>

                    <!-- Error box: hidden by default, shown by showError() on failure -->
                    <div id="login-error" class="error-msg hidden"></div>

                    <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem;">
                        Login
                    </button>
                </form>

                <p class="auth-switch">
                    Don't have an account?
                    <a href="#" id="go-register">Register here</a>
                </p>
            </div>
        </div>
    `;
}

// ---- REGISTER TEMPLATE --------------------------------------
// Same card style as login but with username + email + password fields.
// Shows a success toast on successful registration before redirecting.
function registerTemplate() {
    return `
        <div class="auth-container">
            <div class="auth-card">
                <span class="auth-logo">🌱</span>
                <h1 class="auth-title">Create Account</h1>
                <p class="auth-subtitle">Join ExpenseTracker today</p>

                <form id="register-form" class="auth-form" autocomplete="on">
                    <div class="form-group">
                        <label class="form-label" for="reg-username">Username</label>
                        <input type="text" id="reg-username" class="form-input"
                               placeholder="Choose a username" required autocomplete="username" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="reg-email">Email</label>
                        <input type="email" id="reg-email" class="form-input"
                               placeholder="Enter your email" required autocomplete="email" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="reg-password">Password</label>
                        <input type="password" id="reg-password" class="form-input"
                               placeholder="Create a password" required autocomplete="new-password" />
                    </div>

                    <div id="reg-error"   class="error-msg hidden"></div>
                    <div id="reg-success" class="success-msg hidden"></div>

                    <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem;">
                        Create Account
                    </button>
                </form>

                <p class="auth-switch">
                    Already have an account?
                    <a href="#" id="go-login">Login here</a>
                </p>
            </div>
        </div>
    `;
}

// ---- DASHBOARD TEMPLATE -------------------------------------
// Shows:
//   1. Stats cards row (Total Income / Total Expenses / Balance)
//   2. Quick action buttons
//   3. Last 5 expenses preview list
//   4. Hidden "Add Expense" modal (opened by the + button)
function dashboardTemplate() {
    const s = state.stats;

    // Format a number as ₹1,234.56
    const fmt = n => '₹' + (n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Balance card has different styling depending on sign
    const balClass = s && s.Balance >= 0 ? 'positive' : 'negative';
    const balIcon  = s && s.Balance >= 0 ? '💚' : '⚠️';

    // Last 5 expenses (most recent first) for the preview list
    const recent = [...state.expenses].reverse().slice(0, 5);

    return `
        <!-- PAGE HEADER -->
        <div class="page-header">
            <div>
                <h2 class="page-title">Dashboard</h2>
                <p class="page-subtitle">Hello, ${escHtml(state.user || 'User')} 👋 — here's your financial overview</p>
            </div>
        </div>

        <!-- STATS CARDS: 3 coloured boxes showing key numbers -->
        <div class="stats-grid">
            <div class="stat-card income-card">
                <div class="stat-icon">📈</div>
                <div class="stat-info">
                    <p class="stat-label">Total Income</p>
                    <p class="stat-value">${fmt(s?.TotalIncome)}</p>
                </div>
            </div>
            <div class="stat-card expense-card">
                <div class="stat-icon">📉</div>
                <div class="stat-info">
                    <p class="stat-label">Total Expenses</p>
                    <p class="stat-value">${fmt(s?.TotalExpenses)}</p>
                </div>
            </div>
            <div class="stat-card balance-card ${balClass}">
                <div class="stat-icon">${balIcon}</div>
                <div class="stat-info">
                    <p class="stat-label">Balance</p>
                    <p class="stat-value">${fmt(s?.Balance)}</p>
                </div>
            </div>
        </div>

        <!-- QUICK ACTIONS: shortcuts to common tasks -->
        <div class="quick-actions">
            <h3 class="section-title">Quick Actions</h3>
            <div class="action-btns">
                <button class="btn btn-primary" data-nav="expenses">📋 View All Expenses</button>
                <button class="btn btn-secondary" id="quick-add-expense">➕ Add Expense</button>
                <button class="btn btn-secondary" id="quick-add-income">💵 Add Income</button>
            </div>
        </div>

        <!-- RECENT EXPENSES: last 5 expenses as a simple card list -->
        <div class="recent-expenses" style="margin-top:1.5rem;">
            <h3 class="section-title">Recent Expenses</h3>
            ${recent.length === 0
                ? '<p class="empty-state">No expenses yet. Click "Add Expense" to get started!</p>'
                : `<div class="expense-list">
                    ${recent.map(e => `
                        <div class="expense-item">
                            <div class="expense-info">
                                <span class="expense-title">${escHtml(e.title)}</span>
                            </div>
                            <span class="expense-amount">₹${Number(e.amount).toLocaleString('en-IN')}</span>
                        </div>
                    `).join('')}
                   </div>`
            }
        </div>

        <!-- ADD EXPENSE MODAL: hidden by default, opened by the + Add Expense button -->
        ${addExpenseModalTemplate()}

        <!-- ADD INCOME MODAL: hidden by default, opened by the Add Income button -->
        ${addIncomeModalTemplate()}
    `;
}

// ---- EXPENSES PAGE TEMPLATE ---------------------------------
// Shows:
//   1. Page header + "Add Expense" button
//   2. Filter bar (title search + category dropdown)
//   3. Table of all expenses with Edit / Delete per row
//   4. Hidden Add modal + hidden Edit modal
function expensesTemplate() {
    return `
        <!-- PAGE HEADER with Add Expense button on the right -->
        <div class="page-header">
            <h2 class="page-title">All Expenses</h2>
            <button class="btn btn-primary" id="open-add-modal">➕ Add Expense</button>
        </div>

        <!-- FILTER BAR: inputs that call GET /api/expenses?title=&category= -->
        <div class="filter-bar">
            <input  type="text"   id="filter-title"    class="form-input filter-input" placeholder="Search by title…" />
            <select               id="filter-category" class="form-input filter-input">
                ${categoryOptions('')}
            </select>
            <button class="btn btn-primary"   id="apply-filter">🔍 Search</button>
            <button class="btn btn-outline"   id="clear-filter">✕ Clear</button>
        </div>

        <!-- TABLE: rendered by renderExpenseTable() so it can be refreshed without full re-render -->
        <div class="table-container" id="expense-table-container">
            ${renderExpenseTable()}
        </div>

        <!-- ADD EXPENSE MODAL -->
        ${addExpenseModalTemplate()}

        <!-- EDIT EXPENSE MODAL (pre-filled by openEditModal()) -->
        <div id="edit-expense-modal" class="modal hidden">
            <div class="modal-backdrop"></div>
            <div class="modal-box">
                <div class="modal-header">
                    <h3>✏️ Edit Expense</h3>
                    <button class="modal-close" id="close-edit-modal">✕</button>
                </div>
                ${expenseFormTemplate('edit', 'Update Expense')}
            </div>
        </div>
    `;
}

// ---- INCOME PAGE TEMPLATE -----------------------------------
// Shows:
//   1. Page header + "Add Income" button (opens popup modal)
//   2. Table of all incomes fetched from GET /api/income
//   3. Hidden Add Income modal
function incomeTemplate() {
    return `
        <div class="page-header">
            <div>
                <h2 class="page-title">All Income</h2>
                <p class="page-subtitle">View all your recorded earnings</p>
            </div>
            <button class="btn btn-primary" id="open-add-income-modal">💵 Add Income</button>
        </div>

        <div class="table-container" id="income-table-container">
            ${renderIncomeTable()}
        </div>

        ${addIncomeModalTemplate()}
    `;
}

// ---- REUSABLE: Income Table HTML ----------------------------
function renderIncomeTable() {
    if (state.incomes.length === 0) {
        return '<p class="empty-state">No income recorded yet. Click "Add Income" to get started!</p>';
    }

    return `
        <table class="expense-table">
            <thead>
                <tr>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Description</th>
                </tr>
            </thead>
            <tbody>
                ${[...state.incomes].reverse().map(inc => `
                    <tr>
                        <td class="amount-cell">₹${Number(inc.income).toLocaleString('en-IN')}</td>
                        <td>${inc.date ? new Date(inc.date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>${inc.description ? escHtml(inc.description) : '<span style="color:var(--text-muted)">—</span>'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// ---- REUSABLE: Add Income Modal -----------------------------
// Used on BOTH the Dashboard and the Income page so they share the same popup form.
function addIncomeModalTemplate() {
    return `
        <div id="add-income-modal" class="modal hidden">
            <div class="modal-backdrop"></div>
            <div class="modal-box">
                <div class="modal-header">
                    <h3>💵 Add Income</h3>
                    <button class="modal-close" id="close-income-modal">✕</button>
                </div>
                <form id="income-form" class="auth-form">
                    <div class="form-group">
                        <label class="form-label" for="income-amount">Income Amount (₹)</label>
                        <input type="number" id="income-amount" class="form-input"
                               placeholder="e.g. 50000" min="0" step="0.01" required />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="income-date">Date</label>
                        <input type="date" id="income-date" class="form-input"
                               value="${todayISO()}" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="income-description">Description (optional)</label>
                        <textarea id="income-description" class="form-input" rows="2"
                                  placeholder="e.g. Monthly salary, freelance project, bonus…"></textarea>
                    </div>

                    <div id="income-error" class="error-msg hidden"></div>

                    <div class="modal-footer">
                        <button type="submit" class="btn btn-primary btn-full">💵 Add Income</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

// ---- REUSABLE: Add Expense Modal ----------------------------
// Used on BOTH the Dashboard and the Expenses page so they share the same form.
function addExpenseModalTemplate() {
    return `
        <div id="add-expense-modal" class="modal hidden">
            <div class="modal-backdrop"></div>
            <div class="modal-box">
                <div class="modal-header">
                    <h3>➕ Add New Expense</h3>
                    <button class="modal-close" id="close-add-modal">✕</button>
                </div>
                ${expenseFormTemplate('add', 'Add Expense')}
            </div>
        </div>
    `;
}

// ---- REUSABLE: Expense Form ---------------------------------
// prefix = 'add' or 'edit' — prefixes all input IDs so both forms can coexist
//          in the DOM without id conflicts.
// submitLabel = text on the submit button.
function expenseFormTemplate(prefix, submitLabel) {
    return `
        <form id="${prefix}-expense-form" class="auth-form">
            <div class="form-group">
                <label class="form-label" for="${prefix}-title">Title</label>
                <input type="text" id="${prefix}-title" class="form-input"
                       placeholder="e.g. Grocery shopping" required />
            </div>

            <!-- Amount and Category side by side on wide screens -->
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label" for="${prefix}-amount">Amount (₹)</label>
                    <input type="number" id="${prefix}-amount" class="form-input"
                           placeholder="0.00" min="0" step="0.01" required />
                </div>
                <div class="form-group">
                    <label class="form-label" for="${prefix}-category">Category</label>
                    <select id="${prefix}-category" class="form-input" required>
                        ${categoryOptions('')}
                    </select>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label" for="${prefix}-date">Date</label>
                <input type="date" id="${prefix}-date" class="form-input"
                       value="${todayISO()}" />
            </div>
            <div class="form-group">
                <label class="form-label" for="${prefix}-description">Description (optional)</label>
                <textarea id="${prefix}-description" class="form-input" rows="2"
                          placeholder="Add a note…"></textarea>
            </div>

            <div id="${prefix}-expense-error" class="error-msg hidden"></div>

            <div class="modal-footer">
                <button type="submit" class="btn btn-primary btn-full">${submitLabel}</button>
            </div>
        </form>
    `;
}

// ---- REUSABLE: Expense Table HTML ---------------------------
// Called both during initial render and after filter/CRUD operations
// to update only the table portion without a full page re-render.
function renderExpenseTable() {
    if (state.expenses.length === 0) {
        return '<p class="empty-state">No expenses found. Try clearing the filter or adding a new expense.</p>';
    }

    return `
        <table class="expense-table">
            <thead>
                <tr>
                    <th>Title</th>
                    <th>Amount</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${state.expenses.map(e => `
                    <tr>
                        <td>${escHtml(e.title)}</td>
                        <td class="amount-cell">₹${Number(e.amount).toLocaleString('en-IN')}</td>
                        <td><span class="category-badge">${escHtml(e.category)}</span></td>
                        <td>${e.date ? new Date(e.date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>${e.description ? escHtml(e.description) : '<span style="color:var(--text-muted)">—</span>'}</td>
                        <td class="actions-cell">
                            <button class="btn btn-sm btn-secondary edit-btn"   data-id="${e._id}">✏️ Edit</button>
                            <button class="btn btn-sm btn-danger    delete-btn" data-id="${e._id}">🗑 Delete</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// ---- REUSABLE: Category <option> tags -----------------------
// selected = the value that should be pre-selected (used when editing)
function categoryOptions(selected) {
    const cats = [
        { value: '',              label: 'All Categories' },
        { value: 'Food',          label: '🍔 Food' },
        { value: 'Transport',     label: '🚗 Transport' },
        { value: 'Entertainment', label: '🎬 Entertainment' },
        { value: 'Health',        label: '🏥 Health' },
        { value: 'Shopping',      label: '🛍️ Shopping' },
        { value: 'Education',     label: '📚 Education' },
        { value: 'Utilities',     label: '💡 Utilities' },
        { value: 'Other',         label: '📦 Other' },
    ];
    return cats.map(c =>
        `<option value="${c.value}" ${c.value === selected ? 'selected' : ''}>${c.label}</option>`
    ).join('');
}


// ============================================================
//  EVENT BINDERS — Called after each render() to wire up
//  DOM elements that now exist in the page.
// ============================================================

// Navbar: data-nav buttons navigate to their page; Logout clears session.
function bindNavEvents() {
    document.querySelectorAll('[data-nav]').forEach(btn => {
        btn.addEventListener('click', () => navigate(btn.dataset.nav));
    });
    document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
}

// Login page: form submit + link to Register
function bindLoginEvents() {
    document.getElementById('login-form')?.addEventListener('submit', handleLogin);
    document.getElementById('go-register')?.addEventListener('click', e => {
        e.preventDefault();
        navigate('register');
    });
}

// Register page: form submit + link to Login
function bindRegisterEvents() {
    document.getElementById('register-form')?.addEventListener('submit', handleRegister);
    document.getElementById('go-login')?.addEventListener('click', e => {
        e.preventDefault();
        navigate('login');
    });
}

// Page-specific event binding — called after the main layout renders.
function bindPageEvents() {
    switch (state.page) {

        case 'dashboard':
            // "Quick Add Expense" button opens the expense modal
            document.getElementById('quick-add-expense')
                ?.addEventListener('click', () => openModal('add-expense-modal'));
            // Close expense modal via ✕ button or clicking the dark backdrop
            document.getElementById('close-add-modal')
                ?.addEventListener('click', () => closeModal('add-expense-modal'));
            document.querySelector('#add-expense-modal .modal-backdrop')
                ?.addEventListener('click', () => closeModal('add-expense-modal'));
            // Add expense form submit
            document.getElementById('add-expense-form')
                ?.addEventListener('submit', handleAddExpense);

            // "Add Income" button opens the income modal
            document.getElementById('quick-add-income')
                ?.addEventListener('click', () => openModal('add-income-modal'));
            // Close income modal via ✕ button or clicking the dark backdrop
            document.getElementById('close-income-modal')
                ?.addEventListener('click', () => closeModal('add-income-modal'));
            document.querySelector('#add-income-modal .modal-backdrop')
                ?.addEventListener('click', () => closeModal('add-income-modal'));
            // Add income form submit
            document.getElementById('income-form')
                ?.addEventListener('submit', handleAddIncome);

            // data-nav buttons inside quick-actions
            document.querySelectorAll('[data-nav]').forEach(btn => {
                btn.addEventListener('click', () => navigate(btn.dataset.nav));
            });
            break;

        case 'expenses':
            // Open add modal
            document.getElementById('open-add-modal')
                ?.addEventListener('click', () => openModal('add-expense-modal'));
            // Close add modal
            document.getElementById('close-add-modal')
                ?.addEventListener('click', () => closeModal('add-expense-modal'));
            document.querySelector('#add-expense-modal .modal-backdrop')
                ?.addEventListener('click', () => closeModal('add-expense-modal'));
            // Close edit modal
            document.getElementById('close-edit-modal')
                ?.addEventListener('click', () => closeModal('edit-expense-modal'));
            document.querySelector('#edit-expense-modal .modal-backdrop')
                ?.addEventListener('click', () => closeModal('edit-expense-modal'));
            // Form submits
            document.getElementById('add-expense-form')
                ?.addEventListener('submit', handleAddExpense);
            document.getElementById('edit-expense-form')
                ?.addEventListener('submit', handleEditExpense);
            // Filter bar
            document.getElementById('apply-filter')
                ?.addEventListener('click', handleFilter);
            document.getElementById('clear-filter')
                ?.addEventListener('click', handleClearFilter);
            // Table row action buttons — bound via bindTableEvents() helper
            bindTableEvents();
            break;

        case 'income':
            // Open add income modal
            document.getElementById('open-add-income-modal')
                ?.addEventListener('click', () => openModal('add-income-modal'));
            // Close add income modal
            document.getElementById('close-income-modal')
                ?.addEventListener('click', () => closeModal('add-income-modal'));
            document.querySelector('#add-income-modal .modal-backdrop')
                ?.addEventListener('click', () => closeModal('add-income-modal'));
            // Form submit
            document.getElementById('income-form')
                ?.addEventListener('submit', handleAddIncome);
            break;
    }
}

// Binds Edit and Delete buttons inside the expense table.
// Called separately so it can be re-called after the table HTML is refreshed
// (e.g. after a filter or delete) without re-rendering the whole page.
function bindTableEvents() {
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => handleDeleteExpense(btn.dataset.id));
    });
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(btn.dataset.id));
    });
}


// ============================================================
//  HANDLERS — Async functions that call the API, update state,
//  and re-render (or partially update) the UI.
// ============================================================

// POST /api/auth/login
// Reads the identifier field, decides whether it's an email (contains @)
// or a username, sends the right field name to the server.
async function handleLogin(e) {
    e.preventDefault();

    const identifier = document.getElementById('login-identifier').value.trim();
    const password   = document.getElementById('login-password').value;
    const errorEl    = document.getElementById('login-error');

    // The server's loginUser() accepts either {username, password} or {email, password}
    const isEmail = identifier.includes('@');
    const body    = isEmail
        ? { email: identifier, password }
        : { username: identifier, password };

    const { ok, data } = await api('POST', '/api/auth/login', body);

    if (ok) {
        // Store the username returned by the server so we can display it in the navbar
        state.user = data.user?.username || identifier;
        await loadInitialData();     // Fetch expenses + stats before showing dashboard
        navigate('dashboard');
    } else {
        showError(errorEl, data.message || 'Login failed. Check your credentials.');
    }
}

// POST /api/auth/register
async function handleRegister(e) {
    e.preventDefault();

    const username  = document.getElementById('reg-username').value.trim();
    const email     = document.getElementById('reg-email').value.trim();
    const password  = document.getElementById('reg-password').value;
    const errorEl   = document.getElementById('reg-error');
    const successEl = document.getElementById('reg-success');

    const { ok, data } = await api('POST', '/api/auth/register', { username, email, password });

    if (ok) {
        state.user = data.user?.username || username;
        successEl.textContent = '✅ Account created! Redirecting to dashboard…';
        successEl.classList.remove('hidden');
        await loadInitialData();
        // Short delay so the user sees the success message before the page changes
        setTimeout(() => navigate('dashboard'), 1000);
    } else {
        showError(errorEl, data.message || 'Registration failed.');
    }
}

// POST /api/auth/logout — clears the JWT cookie server-side, resets local state
async function handleLogout() {
    await api('POST', '/api/auth/logout');
    state.user     = null;
    state.expenses = [];
    state.incomes  = [];
    state.stats    = null;
    navigate('login');
}

// POST /api/expenses — creates a new expense, then refreshes data and re-renders
async function handleAddExpense(e) {
    e.preventDefault();

    const title       = document.getElementById('add-title').value.trim();
    const amount      = parseFloat(document.getElementById('add-amount').value);
    const category    = document.getElementById('add-category').value;
    const date        = document.getElementById('add-date').value;
    const description = document.getElementById('add-description').value.trim();
    const errorEl     = document.getElementById('add-expense-error');

    const { ok, data } = await api('POST', '/api/expenses', { title, amount, category, date, description });

    if (ok) {
        closeModal('add-expense-modal');
        // Reload both expenses list and stats so numbers stay in sync
        await Promise.all([loadExpenses(), loadStats()]);
        render();   // Full re-render to reflect new expense everywhere
    } else {
        showError(errorEl, data.message || 'Failed to add expense.');
    }
}

// PUT /api/expenses/:id — updates the expense currently in state.editingId
async function handleEditExpense(e) {
    e.preventDefault();

    const id          = state.editingId;
    const title       = document.getElementById('edit-title').value.trim();
    const amount      = parseFloat(document.getElementById('edit-amount').value);
    const category    = document.getElementById('edit-category').value;
    const date        = document.getElementById('edit-date').value;
    const description = document.getElementById('edit-description').value.trim();
    const errorEl     = document.getElementById('edit-expense-error');

    const { ok, data } = await api('PUT', `/api/expenses/${id}`, { title, amount, category, date, description });

    if (ok) {
        state.editingId = null;
        closeModal('edit-expense-modal');
        await Promise.all([loadExpenses(), loadStats()]);
        render();
    } else {
        showError(errorEl, data.message || 'Failed to update expense.');
    }
}

// DELETE /api/expenses/:id — asks for confirmation then deletes
async function handleDeleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense? This cannot be undone.')) return;

    const { ok, data } = await api('DELETE', `/api/expenses/${id}`);

    if (ok) {
        await Promise.all([loadExpenses(), loadStats()]);
        // Instead of full re-render, just swap out the table HTML to avoid modal flicker
        const container = document.getElementById('expense-table-container');
        if (container) {
            container.innerHTML = renderExpenseTable();
            bindTableEvents();    // Re-attach events to the new table rows
        } else {
            render();
        }
    } else {
        alert(data.message || 'Failed to delete expense.');
    }
}

// GET /api/expenses with optional ?title= and ?category= query params
async function handleFilter() {
    const title    = document.getElementById('filter-title')?.value.trim() || '';
    const category = document.getElementById('filter-category')?.value     || '';

    const params = new URLSearchParams();
    if (title)    params.set('title', title);
    if (category) params.set('category', category);

    const { ok, data } = await api('GET', `/api/expenses?${params.toString()}`);

    if (ok) {
        state.expenses = data.Expenses || [];
        // Partial refresh: only replace the table, not the whole page
        const container = document.getElementById('expense-table-container');
        if (container) {
            container.innerHTML = renderExpenseTable();
            bindTableEvents();
        }
    }
}

// Clears filter inputs and re-fetches the full expense list
async function handleClearFilter() {
    const titleEl    = document.getElementById('filter-title');
    const categoryEl = document.getElementById('filter-category');
    if (titleEl)    titleEl.value    = '';
    if (categoryEl) categoryEl.value = '';

    await loadExpenses();

    const container = document.getElementById('expense-table-container');
    if (container) {
        container.innerHTML = renderExpenseTable();
        bindTableEvents();
    }
}

// POST /api/add-income — adds an income record, closes modal, refreshes data & re-renders
async function handleAddIncome(e) {
    e.preventDefault();

    const incomeAmount = parseFloat(document.getElementById('income-amount').value);
    const date         = document.getElementById('income-date').value;
    const description  = document.getElementById('income-description').value.trim();
    const errorEl      = document.getElementById('income-error');

    const { ok, data } = await api('POST', '/api/add-income', { incomeAmount, date, description });

    if (ok) {
        closeModal('add-income-modal');
        document.getElementById('income-form')?.reset();
        await Promise.all([loadIncomes(), loadStats()]);
        render();
    } else {
        showError(errorEl, data.message || 'Failed to add income.');
    }
}


// ============================================================
//  MODAL HELPERS
// ============================================================

// Opens a modal by removing the 'hidden' class from its container div.
function openModal(id) {
    document.getElementById(id)?.classList.remove('hidden');
}

// Closes a modal by re-adding the 'hidden' class.
function closeModal(id) {
    document.getElementById(id)?.classList.add('hidden');
}

// Opens the edit modal and pre-fills all form fields with the expense's current data.
// Looks up the expense from state.expenses using its _id.
function openEditModal(id) {
    const expense = state.expenses.find(e => e._id === id);
    if (!expense) return;

    state.editingId = id;   // Remember which expense we're editing for handleEditExpense()
    openModal('edit-expense-modal');

    // Pre-fill each field so the user sees the current values
    document.getElementById('edit-title').value       = expense.title       || '';
    document.getElementById('edit-amount').value      = expense.amount      || '';
    document.getElementById('edit-category').value    = expense.category    || '';
    document.getElementById('edit-description').value = expense.description || '';

    // Date from MongoDB comes as ISO string "2026-11-27T..." — slice to "YYYY-MM-DD"
    document.getElementById('edit-date').value =
        expense.date ? expense.date.split('T')[0] : todayISO();
}


// ============================================================
//  DATA LOADERS — Fetch data from the server and store in state.
// ============================================================

// GET /api/expenses → state.expenses[]
// getAllExpenses now returns _id, title, amount, category, date, description
async function loadExpenses() {
    const { ok, data } = await api('GET', '/api/expenses');
    if (ok) state.expenses = data.Expenses || [];
}

// GET /api/income → state.incomes[]
async function loadIncomes() {
    const { ok, data } = await api('GET', '/api/income');
    if (ok) state.incomes = data.income || [];
}

// GET /api/stats → state.stats { TotalIncome, TotalExpenses, Balance }
async function loadStats() {
    const { ok, data } = await api('GET', '/api/stats');
    if (ok) state.stats = data;
}

// Runs all loaders in parallel (faster than sequential)
async function loadInitialData() {
    await Promise.all([loadExpenses(), loadIncomes(), loadStats()]);
}


// ============================================================
//  UTILITY FUNCTIONS
// ============================================================

// Displays an error message inside a given element, then auto-hides after 4 seconds.
function showError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 4000);
}

// Returns today's date as "YYYY-MM-DD" for use as a default value in date inputs.
function todayISO() {
    return new Date().toISOString().split('T')[0];
}

// Escapes HTML special characters to prevent XSS when displaying user-provided strings.
// e.g. a title containing "<script>" becomes "&lt;script&gt;" and renders as plain text.
function escHtml(str) {
    return String(str)
        .replace(/&/g,  '&amp;')
        .replace(/</g,  '&lt;')
        .replace(/>/g,  '&gt;')
        .replace(/"/g,  '&quot;')
        .replace(/'/g,  '&#39;');
}


// ============================================================
//  INIT — Runs once on page load.
//
//  Tries GET /api/stats using the cookie that may still be in
//  the browser from a previous session.
//    → If the server returns 200: the cookie is still valid,
//      the user is already logged in → go straight to dashboard.
//    → If the server returns 401: no valid session → show login.
// ============================================================
async function init() {
    const { ok, data } = await api('GET', '/api/stats');

    if (ok) {
        // Cookie is still valid — restore session
        state.stats = data;
        await Promise.all([loadExpenses(), loadIncomes()]);
        // We don't have the username stored locally, so we try to get it from
        // the expenses or incomes list (each record has user = username string).
        // If none yet, fall back to 'User'.
        state.user = state.expenses[0]?.user || state.incomes[0]?.user || 'User';
        navigate('dashboard');
    } else {
        navigate('login');
    }
}

init();
