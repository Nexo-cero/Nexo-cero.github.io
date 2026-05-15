/**
 * js/company-jobs.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Página de ofertas de empresas (company-jobs.html).
 *  - Carga solicitudes de empresas desde GET /api/requests/company
 *  - Filtros por tipo de servicio y zona
 *  - Búsqueda en tiempo real por título o empresa
 * ─────────────────────────────────────────────────────────────
 */

let allCompanyJobs = [];
let activeFilters = {
    work_type: '',
    location: '',
    search: ''
};

document.addEventListener('DOMContentLoaded', async () => {
    initAuth();
    initNotifications();
    initChips();
    initSearch();
    await loadCompanyJobs();
});

async function loadCompanyJobs() {
    showLoading(true);

    try {
        const res = await fetch('/api/requests/company');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        allCompanyJobs = await res.json();
        applyFilters();
    } catch (err) {
        console.error('[company-jobs] Error:', err);
        document.getElementById('stateLoading').classList.add('hidden');
        document.getElementById('stateEmpty').classList.remove('hidden');
        document.querySelector('.dir-empty p').textContent =
            'No se pudo cargar las ofertas. Verifica tu conexión.';
    }
}

function initChips() {
    ['chipWorkType', 'chipLocation'].forEach(groupId => {
        const group = document.getElementById(groupId);
        const filter = groupId === 'chipWorkType' ? 'work_type' : 'location';
        group.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                group.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                activeFilters[filter] = chip.dataset.value;
                applyFilters();
            });
        });
    });
}

function initSearch() {
    const input = document.getElementById('searchInput');
    const btnClear = document.getElementById('btnClearSearch');
    let timeout;

    input.addEventListener('input', () => {
        clearTimeout(timeout);
        const val = input.value.trim();
        btnClear.classList.toggle('hidden', !val);
        activeFilters.search = val.toLowerCase();
        timeout = setTimeout(applyFilters, 250);
    });
}

function clearFilters() {
    activeFilters = { work_type: '', location: '', search: '' };

    ['chipWorkType', 'chipLocation'].forEach(groupId => {
        const group = document.getElementById(groupId);
        group.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        group.querySelector('.chip[data-value=""]').classList.add('active');
    });

    document.getElementById('searchInput').value = '';
    document.getElementById('btnClearSearch').classList.add('hidden');

    applyFilters();
    document.getElementById('filtersPanel').classList.remove('open');
}

function toggleFilters() {
    document.getElementById('filtersPanel').classList.toggle('open');
}

function applyFilters() {
    const { work_type, location, search } = activeFilters;

    let filtered = allCompanyJobs.filter(r => {
        if (work_type && r.work_type !== work_type) return false;
        if (location && r.location !== location) return false;
        if (search) {
            const haystack = `${r.title} ${r.work_type} ${r.description} ${r.company_name}`.toLowerCase();
            if (!haystack.includes(search)) return false;
        }
        return true;
    });

    renderCompanyJobs(filtered);
}

function renderCompanyJobs(jobs) {
    showLoading(false);

    const grid = document.getElementById('companyGrid');
    const empty = document.getElementById('stateEmpty');
    const countEl = document.getElementById('resultsCount');

    if (!jobs.length) {
        grid.classList.add('hidden');
        empty.classList.remove('hidden');
        countEl.innerHTML = 'Sin resultados';
        return;
    }

    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    const total = jobs.length;
    countEl.innerHTML = `<strong>${total}</strong> oferta${total !== 1 ? 's' : ''} disponible${total !== 1 ? 's' : ''}`;

    grid.innerHTML = '';
    jobs.forEach((r, idx) => {
        const card = document.createElement('article');
        card.className = 'company-full-card';
        card.style.animationDelay = `${idx * 0.05}s`;
        const fecha = new Date(r.created_at)
            .toLocaleDateString('es-PA', { year:'numeric', month:'short', day:'numeric' });
        card.innerHTML = `
            <span class="req-badge">Empresa</span>
            <h3>${r.title}</h3>
            <p class="req-desc">${r.description}</p>
            <div class="req-meta">
                <span class="req-type">${r.work_type}</span>
                <span>${r.location}</span>
                <span>Por: ${r.company_name}</span>
                <span class="req-date">${fecha}</span>
            </div>
            <div class="req-actions">
                <button class="btn-apply-full" onclick="applyToJob(${r.id})">
                    Aplicar a esta oferta
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function applyToJob(id) {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'app.html#login';
        return;
    }
    showToast('Función de aplicación próximamente.', 'info');
}

function showLoading(show) {
    document.getElementById('stateLoading').classList.toggle('hidden', !show);
    document.getElementById('companyGrid').classList.toggle('hidden', show);
    document.getElementById('stateEmpty').classList.add('hidden');
    if (show) {
        document.getElementById('resultsCount').textContent = 'Cargando ofertas...';
    }
}
