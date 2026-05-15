/**
 * js/notifications.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Sistema de notificaciones en tiempo real con Socket.io.
 * ─────────────────────────────────────────────────────────────
 */

let socket = null;

/* ══════════════════════════════════════════════════════════════
   CONEXIÓN SOCKET
   ══════════════════════════════════════════════════════════════ */

function connectSocket() {
    const user = getCurrentUser();
    if (!user || (socket && socket.connected)) return;

    // Protección: si socket.io no cargó, no bloquear
    if (typeof io === "undefined") {
        console.warn("[socket] Socket.io no disponible.");
        return;
    }

    socket = io();

    socket.on('connect', () => {
        socket.emit('register', user.id);
        console.log('[socket] Conectado como usuario', user.id);
    });

    socket.on('notification', (notif) => {
        handleIncomingNotif(notif);
    });
}

function handleIncomingNotif(notif) {
    incrementBadge();
    showToast(notif.title, 'success');

    const list = document.getElementById('notifList');
    const panel = document.getElementById('notifPanel');
    if (list && panel && !panel.classList.contains('hidden')) {
        list.prepend(buildNotifItem(notif));
    }
}

/* ══════════════════════════════════════════════════════════════
   CAMPANA EN EL NAV
   ══════════════════════════════════════════════════════════════ */

function injectNotifBell() {
    if (document.getElementById('notifBell')) return;
    const navArea = document.getElementById('navAuthArea');
    if (!navArea) return;

    const bell = document.createElement('div');
    bell.id        = 'notifBell';
    bell.className = 'notif-bell';
    bell.innerHTML = `
        <button class="notif-bell-btn" onclick="toggleNotifPanel()" aria-label="Notificaciones">
            🔔
            <span class="notif-badge hidden" id="notifBadge">0</span>
        </button>
        <div class="notif-panel hidden" id="notifPanel">
            <div class="notif-panel-header">
                <h3>Notificaciones</h3>
                <button class="notif-read-all" onclick="markAllRead()">Marcar todas leídas</button>
            </div>
            <div class="notif-list" id="notifList">
                <p class="notif-empty">Cargando...</p>
            </div>
        </div>
    `;

    navArea.insertBefore(bell, navArea.firstChild);

    document.addEventListener('click', (e) => {
        const bellEl = document.getElementById('notifBell');
        if (bellEl && !bellEl.contains(e.target)) {
            document.getElementById('notifPanel')?.classList.add('hidden');
        }
    });

    loadNotifications();
    connectSocket();
}

function toggleNotifPanel() {
    const panel = document.getElementById('notifPanel');
    if (!panel) return;
    const isOpen = !panel.classList.contains('hidden');
    panel.classList.toggle('hidden', isOpen);
    if (!isOpen) loadNotifications();
}

/* ══════════════════════════════════════════════════════════════
   CARGAR NOTIFICACIONES
   ══════════════════════════════════════════════════════════════ */

async function loadNotifications() {
    const list = document.getElementById('notifList');
    if (!list) return;
    list.innerHTML = '<p class="notif-empty">Cargando...</p>';

    try {
        const [notifsRes, countRes] = await Promise.all([
            fetch('/api/notifications',             { headers: getAuthHeaders() }),
            fetch('/api/notifications/unread-count', { headers: getAuthHeaders() })
        ]);
        if (!notifsRes.ok) throw new Error();

        const notifs    = await notifsRes.json();
        const countData = countRes.ok ? await countRes.json() : { count: 0 };

        updateBadge(countData.count);

        if (!notifs.length) {
            list.innerHTML = '<p class="notif-empty">No tienes notificaciones.</p>';
            return;
        }
        list.innerHTML = '';
        notifs.forEach(n => list.appendChild(buildNotifItem(n)));

    } catch {
        list.innerHTML = '<p class="notif-empty" style="color:#ef4444;">Error al cargar.</p>';
    }
}

function buildNotifItem(notif) {
    const item  = document.createElement('div');
    item.className = `notif-item ${notif.is_read ? '' : 'unread'}`;
    item.dataset.id = notif.id;

    let data = {};
    if (notif.data) {
        try {
            data = typeof notif.data === 'string' ? JSON.parse(notif.data) : notif.data;
        } catch { data = {}; }
    }

    const fecha = new Date(notif.created_at).toLocaleDateString('es-PA', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });

    const typeIcons = {
        new_request:      '',
        request_pending:  '',
        request_sent:     '',
        request_accepted: '',
        request_rejected: '',
    };
    const icon = typeIcons[notif.type] || '🔔';

    let actionsHTML = '';
    if ((notif.type === 'new_request' || notif.type === 'request_pending') && data.request_id) {
        actionsHTML = `
            <div class="notif-actions">
                <button class="notif-btn accept"
                    onclick="acceptRequest(${data.request_id}, ${notif.id})">
                    Aceptar
                </button>
                <button class="notif-btn reject"
                    onclick="rejectRequest(${data.request_id}, ${notif.id})">
                    Rechazar
                </button>
            </div>`;
    }

    item.innerHTML = `
        <div class="notif-top">
            <span class="notif-icon">${icon}</span>
            <div class="notif-body">
                <span class="notif-title">${escapeHtml(notif.title)}</span>
                <p class="notif-msg">${escapeHtml(notif.message)}</p>
                ${actionsHTML}
            </div>
            <span class="notif-time">${fecha}</span>
        </div>
    `;

    if (!actionsHTML) {
        item.style.cursor = 'pointer';
        item.addEventListener('click', () => markRead(notif.id, item));
    }

    return item;
}

/* ══════════════════════════════════════════════════════════════
   LEER NOTIFICACIONES
   ══════════════════════════════════════════════════════════════ */

async function markRead(notifId, itemEl) {
    if (!itemEl || !itemEl.classList.contains('unread')) return;
    try {
        await fetch(`/api/notifications/${notifId}/read`, {
            method: 'PUT', headers: getAuthHeaders()
        });
        itemEl.classList.remove('unread');
        decrementBadge();
    } catch { /* silencioso */ }
}

async function markAllRead() {
    try {
        await fetch('/api/notifications/read-all', {
            method: 'PUT', headers: getAuthHeaders()
        });
        document.querySelectorAll('.notif-item.unread')
            .forEach(el => el.classList.remove('unread'));
        updateBadge(0);
        showToast('Todas las notificaciones marcadas como leídas.', 'success');
    } catch {
        showToast('Error al marcar leídas.', 'error');
    }
}

/* ══════════════════════════════════════════════════════════════
   BADGE
   ══════════════════════════════════════════════════════════════ */

function updateBadge(count) {
    const badge = document.getElementById('notifBadge');
    if (!badge) return;
    if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}
function incrementBadge() {
    const badge = document.getElementById('notifBadge');
    updateBadge((parseInt(badge?.textContent) || 0) + 1);
}
function decrementBadge() {
    const badge = document.getElementById('notifBadge');
    updateBadge(Math.max(0, (parseInt(badge?.textContent) || 0) - 1));
}

/* ══════════════════════════════════════════════════════════════
   ENVIAR SOLICITUD A TRABAJADOR
   ══════════════════════════════════════════════════════════════ */

function openSendRequestModal(workerId, workerName, workType) {
    const user = getCurrentUser();
    if (!user) {
        showToast('Debes iniciar sesión para enviar solicitudes.', 'error');
        setTimeout(() => { window.location.href = 'app.html#login'; }, 1500);
        return;
    }

    const modal = document.getElementById('sendRequestModal');
    if (!modal) return;

    modal.dataset.workerId = workerId;
    document.getElementById('srWorkerName').textContent = workerName;

    // Pre-rellenar el tipo de trabajo
    const wtSelect = document.getElementById('srWorkType');
    if (wtSelect) {
        for (let opt of wtSelect.options) {
            if (opt.value === workType) { opt.selected = true; break; }
        }
    }

    document.getElementById('srFormMsg').textContent = '';
    modal.classList.remove('hidden');
}

function closeSendRequestModal() {
    document.getElementById('sendRequestModal')?.classList.add('hidden');
}

async function submitSendRequest(event) {
    event.preventDefault();
    const form     = event.target;
    const modal    = document.getElementById('sendRequestModal');
    const workerId = modal?.dataset.workerId;
    const msgEl    = document.getElementById('srFormMsg');
    const btn      = form.querySelector('button[type="submit"]');

    msgEl.textContent = '';
    btn.disabled      = true;
    btn.textContent   = 'Enviando...';

    try {
        const res    = await fetch('/api/requests', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify({
                worker_id:   parseInt(workerId),
                title:       form.title.value.trim(),
                description: form.description.value.trim(),
                work_type:   form.work_type.value,
                location:    form.location.value
            })
        });
        const result = await res.json();

        if (!res.ok) {
            if (res.status === 403) {
                showToast(result.message, 'error');
            }
            if (result.auto_rejected) {
                closeSendRequestModal();
                showToast('El trabajador no está disponible en este momento.', 'error');
            } else {
                msgEl.style.color = '#ef4444';
                msgEl.textContent = result.message;
            }
        } else {
            closeSendRequestModal();
            form.reset();
            showToast(result.message, 'success');
        }
    } catch {
        msgEl.style.color = '#ef4444';
        msgEl.textContent = 'Error de conexión. Intenta nuevamente.';
    }

    btn.disabled    = false;
    btn.textContent = 'Enviar solicitud';
}

/* ══════════════════════════════════════════════════════════════
   TRABAJADOR: ACEPTAR / RECHAZAR
   ══════════════════════════════════════════════════════════════ */

async function acceptRequest(requestId, notifId) {
    try {
        const res    = await fetch(`/api/requests/${requestId}/accept`, {
            method: 'PUT', headers: getAuthHeaders()
        });
        const result = await res.json();
        if (res.ok) {
            showToast('¡Solicitud aceptada! Trabajo en progreso.', 'success');
            removeNotifActions(notifId);
            const item = document.querySelector(`.notif-item[data-id="${notifId}"]`);
            markRead(notifId, item);
        } else {
            showToast(result.message || 'Error al aceptar.', 'error');
        }
    } catch { showToast('Error de conexión.', 'error'); }
}

async function rejectRequest(requestId, notifId) {
    try {
        const res    = await fetch(`/api/requests/${requestId}/reject`, {
            method: 'PUT', headers: getAuthHeaders()
        });
        const result = await res.json();
        if (res.ok) {
            showToast('Solicitud rechazada.', 'success');
            removeNotifActions(notifId);
            const item = document.querySelector(`.notif-item[data-id="${notifId}"]`);
            markRead(notifId, item);
        } else {
            showToast(result.message || 'Error al rechazar.', 'error');
        }
    } catch { showToast('Error de conexión.', 'error'); }
}

function removeNotifActions(notifId) {
    document.querySelector(`.notif-item[data-id="${notifId}"] .notif-actions`)?.remove();
}

/* ══════════════════════════════════════════════════════════════
   INICIALIZACIÓN
   ══════════════════════════════════════════════════════════════ */

function initNotifications() {
    const user = getCurrentUser();
    if (!user) return;

    injectNotifBell();

    document.getElementById('sendRequestForm')
        ?.addEventListener('submit', submitSendRequest);
    document.getElementById('btnCloseSendRequest')
        ?.addEventListener('click', closeSendRequestModal);
}

// Auto-inicializar en todas las páginas con usuario logueado
document.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    if (!user) return;
    injectNotifBell();
    connectSocket();
});
