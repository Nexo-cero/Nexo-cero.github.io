/**
 * js/listings.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Vista previa de 3 secciones en app.html:
 *   1. Solicitudes de trabajo (clientes individuales)
 *   2. Trabajadores disponibles
 *   3. Solicitudes de empresas
 * Compatible con el nuevo sistema de autenticación (auth.js v2).
 * ─────────────────────────────────────────────────────────────
 */

const PREVIEW_LIMIT = 3;

/* ══════════════════════════════════════════════════════════════
   1. SOLICITUDES DE TRABAJO (clientes individuales)
   ══════════════════════════════════════════════════════════════ */

async function renderClientRequestsPreview() {
    const grid = document.getElementById('clientRequestsGrid');
    if (!grid) return;

    try {
        const res = await fetch('/api/requests/available');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const items = await res.json();
        grid.innerHTML = '';

        if (!items.length) {
            grid.innerHTML = emptyState('', 'Sin solicitudes de trabajo');
            grid.querySelector('.feed-footer') || grid.insertAdjacentHTML('afterend', '');
            return;
        }

        items.slice(0, PREVIEW_LIMIT).forEach(item => {
            const card = document.createElement('article');
            card.className = 'request-preview-card';
            const fecha = new Date(item.created_at)
                .toLocaleDateString('es-PA', { year:'numeric', month:'short', day:'numeric' });
            card.innerHTML = `
                <span class="card-source">Solicitud</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.description)}</p>
                <div class="card-meta">
                    <span class="card-type">${escapeHtml(item.work_type)}</span>
                    <span>${escapeHtml(item.location)} · ${escapeHtml(item.client_name)}</span>
                </div>
                <div class="card-meta" style="border:none;padding-top:0.5rem;margin-top:0;">
                    <span style="font-size:0.7rem;">${fecha}</span>
                    <button class="btn-respond" onclick="respondToRequest(${item.id})">Responder</button>
                </div>
            `;
            grid.appendChild(card);
        });

    } catch (error) {
        grid.innerHTML = '<p class="message">No se pudieron cargar las solicitudes.</p>';
        console.error('[listings] Error client requests:', error);
    }
}

/* ══════════════════════════════════════════════════════════════
   2. TRABAJADORES DISPONIBLES
   ══════════════════════════════════════════════════════════════ */

async function renderAvailableWorkersPreview() {
    const grid = document.getElementById('availableWorkersGrid');
    if (!grid) return;

    try {
        const res = await fetch('/api/workers/available');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const workers = await res.json();
        grid.innerHTML = '';

        if (!workers.length) {
            grid.innerHTML = emptyState('', 'Sin trabajadores disponibles');
            return;
        }

        workers.slice(0, PREVIEW_LIMIT).forEach(w => {
            const card = document.createElement('article');
            card.className = 'worker-preview-card';
            const initial = (w.full_name || w.name || '?')[0].toUpperCase();
            const avgRating = parseFloat(w.avg_rating || 0).toFixed(1);
            const starsHTML = buildStars(w.avg_rating || 0);
            const reviewCount = w.review_count || 0;
            const name = escapeHtml(w.full_name || w.name || '');
            const type = escapeHtml(w.work_type || '');
            const loc  = escapeHtml(w.location || '');
            const bio  = escapeHtml(w.bio || '');
            card.innerHTML = `
                <span class="card-source">Disponible</span>
                <div class="worker-preview-top">
                    <div class="worker-preview-avatar">${initial}</div>
                    <div class="worker-preview-info">
                        <p class="worker-preview-name">${name}</p>
                        <span class="worker-preview-type">${type}</span>
                        <p class="worker-preview-location">${loc}</p>
                    </div>
                </div>
                <p class="worker-preview-bio">${bio || 'Profesional en ' + type + '.'}</p>
                <div class="worker-preview-footer">
                    <div class="worker-preview-rating">
                        <div class="stars">${starsHTML}</div>
                        <span class="rating-val">${avgRating}</span>
                        <span style="font-size:0.65rem;color:#3a3a3a;">(${reviewCount})</span>
                    </div>
                    <button class="btn-view-profile" onclick="window.location.href='workers.html'">
                        Ver perfil →
                    </button>
                </div>
            `;
            grid.appendChild(card);
        });

    } catch (error) {
        grid.innerHTML = '<p class="message">No se pudieron cargar los trabajadores.</p>';
        console.error('[listings] Error workers:', error);
    }
}

/* ══════════════════════════════════════════════════════════════
   3. SOLICITUDES DE EMPRESAS
   ══════════════════════════════════════════════════════════════ */

async function renderCompanyRequestsPreview() {
    const grid = document.getElementById('companyRequestsGrid');
    if (!grid) return;

    try {
        const res = await fetch('/api/requests/company');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const items = await res.json();
        grid.innerHTML = '';

        if (!items.length) {
            grid.innerHTML = emptyState('', 'Sin ofertas de empresas');
            return;
        }

        items.slice(0, PREVIEW_LIMIT).forEach(item => {
            const card = document.createElement('article');
            card.className = 'company-preview-card';
            const fecha = new Date(item.created_at)
                .toLocaleDateString('es-PA', { year:'numeric', month:'short', day:'numeric' });
            card.innerHTML = `
                <span class="card-source">Empresa</span>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.description)}</p>
                <div class="card-meta">
                    <span class="card-type">${escapeHtml(item.work_type)}</span>
                    <span>${escapeHtml(item.location)} · ${escapeHtml(item.company_name)}</span>
                </div>
                <div class="card-meta" style="border:none;padding-top:0.5rem;margin-top:0;">
                    <span style="font-size:0.7rem;">${fecha}</span>
                    <button class="btn-apply" onclick="applyToCompany(${item.id})">Aplicar</button>
                </div>
            `;
            grid.appendChild(card);
        });

    } catch (error) {
        grid.innerHTML = '<p class="message">No se pudieron cargar las ofertas.</p>';
        console.error('[listings] Error company requests:', error);
    }
}

/* ══════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════ */

function emptyState(icon, message) {
    const iconHTML = icon ? `<p style="font-size:2rem;margin-bottom:0.5rem;">${icon}</p>` : '';
    return `
        <div style="grid-column:1/-1;text-align:center;padding:2.5rem;color:#3a3a3a;">
            ${iconHTML}
            <p style="font-size:0.85rem;">${message}</p>
        </div>`;
}

// Uses buildStars from constants.js

let currentRequestId = null;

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
            initListings();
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
            initListings();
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

function applyToCompany(id) {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'app.html#login';
        return;
    }
    showToast('Función de aplicación próximamente.', 'info');
}

function initListings() {
    renderClientRequestsPreview();
    renderAvailableWorkersPreview();
    renderCompanyRequestsPreview();
}
