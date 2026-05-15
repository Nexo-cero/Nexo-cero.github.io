/**
 * js/requests.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Página de solicitudes de trabajo (requests.html).
 *  - Carga solicitudes disponibles desde GET /api/requests/available
 *  - Filtros por tipo de trabajo y zona
 *  - Búsqueda en tiempo real por título o tipo
 * ─────────────────────────────────────────────────────────────
 */

let allRequests = [];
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
    await loadRequests();
});

async function loadRequests() {
    showLoading(true);

    try {
        const res = await fetch('/api/requests/available');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        allRequests = await res.json();
        applyFilters();
    } catch (err) {
        console.error('[requests] Error:', err);
        document.getElementById('stateLoading').classList.add('hidden');
        document.getElementById('stateEmpty').classList.remove('hidden');
        document.querySelector('.dir-empty p').textContent =
            'No se pudo cargar las solicitudes. Verifica tu conexión.';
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

    let filtered = allRequests.filter(r => {
        if (work_type && r.work_type !== work_type) return false;
        if (location && r.location !== location) return false;
        if (search) {
            const haystack = `${r.title} ${r.work_type} ${r.description} ${r.client_name}`.toLowerCase();
            if (!haystack.includes(search)) return false;
        }
        return true;
    });

    renderRequests(filtered);
}

function renderRequests(requests) {
    showLoading(false);

    const grid = document.getElementById('requestsGrid');
    const empty = document.getElementById('stateEmpty');
    const countEl = document.getElementById('resultsCount');

    if (!requests.length) {
        grid.classList.add('hidden');
        empty.classList.remove('hidden');
        countEl.innerHTML = 'Sin resultados';
        return;
    }

    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    const total = requests.length;
    countEl.innerHTML = `<strong>${total}</strong> solicitud${total !== 1 ? 'es' : ''} disponible${total !== 1 ? 's' : ''}`;

    grid.innerHTML = '';
    requests.forEach((r, idx) => {
        const card = document.createElement('article');
        card.className = 'request-full-card';
        card.style.animationDelay = `${idx * 0.05}s`;
        const fecha = new Date(r.created_at)
            .toLocaleDateString('es-PA', { year:'numeric', month:'short', day:'numeric' });
        card.innerHTML = `
            <span class="req-badge">Solicitud</span>
            <h3>${r.title}</h3>
            <p class="req-desc">${r.description}</p>
            <div class="req-meta">
                <span class="req-type">${r.work_type}</span>
                <span>${r.location}</span>
                <span>Por: ${r.client_name}</span>
                <span class="req-date">${fecha}</span>
            </div>
            <div class="req-actions">
                <button class="btn-respond-full" onclick="respondToRequest(${r.id})">
                    Responder solicitud
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function respondToRequest(id) {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'app.html#login';
        return;
    }
    if (user.role !== 'worker') {
        showToast('Solo los trabajadores pueden responder solicitudes.', 'error');
        return;
    }
    currentRequestId = id;
    fetch(`/api/requests/${id}`, { headers: getAuthHeaders() })
        .then(res => {
            if (!res.ok) throw new Error('Not found');
            return res.json();
        })
        .then(data => {
            document.getElementById('respondRequestTitle').textContent =
                `¿Deseas aceptar o rechazar la solicitud "${data.title}"?`;
            document.getElementById('respondModal').classList.remove('hidden');
        })
        .catch(() => {
            showToast('Error al cargar la solicitud.', 'error');
        });
}

function showLoading(show) {
    document.getElementById('stateLoading').classList.toggle('hidden', !show);
    document.getElementById('requestsGrid').classList.toggle('hidden', show);
    document.getElementById('stateEmpty').classList.add('hidden');
    if (show) {
        document.getElementById('resultsCount').textContent = 'Cargando solicitudes...';
    }
}

let currentRequestId = null;

document.getElementById('btnCancelRespond').addEventListener('click', () => {
    document.getElementById('respondModal').classList.add('hidden');
    currentRequestId = null;
});

document.getElementById('btnAcceptRequest').addEventListener('click', async () => {
    if (!currentRequestId) return;
    const btn = document.getElementById('btnAcceptRequest');
    btn.disabled = true;
    try {
        const res = await fetch(`/api/requests/${currentRequestId}/accept`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            showToast('Solicitud aceptada.', 'success');
            document.getElementById('respondModal').classList.add('hidden');
            await loadRequests();
        } else {
            const data = await res.json();
            showToast(data.message || 'Error al aceptar.', 'error');
        }
    } catch {
        showToast('Error de conexión.', 'error');
    } finally {
        btn.disabled = false;
        currentRequestId = null;
    }
});

document.getElementById('btnRejectRequest').addEventListener('click', async () => {
    if (!currentRequestId) return;
    const btn = document.getElementById('btnRejectRequest');
    btn.disabled = true;
    try {
        const res = await fetch(`/api/requests/${currentRequestId}/reject`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            showToast('Solicitud rechazada.', 'success');
            document.getElementById('respondModal').classList.add('hidden');
            await loadRequests();
        } else {
            const data = await res.json();
            showToast(data.message || 'Error al rechazar.', 'error');
        }
    } catch {
        showToast('Error de conexión.', 'error');
    } finally {
        btn.disabled = false;
        currentRequestId = null;
    }
});
