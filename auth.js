/* js/admin.js — BoscasExpress v2.1
   Panel de administracion: verificaciones, usuarios, estadisticas */

let currentVerifUserId = null;

const LEVEL_LABELS = { basic: 'Básico', verified: 'Verificado', trusted: 'Confiable' };
const DOC_TYPE_LABELS = {
    cedula_front: 'Cédula frontal', cedula_back: 'Cédula trasera',
    diploma: 'Diploma', record_policivo: 'Récord policivo',
    ruc: 'RUC', comercial_license: 'Licencia comercial'
};
const STATUS_LABELS = { pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado' };

document.addEventListener('DOMContentLoaded', initAdmin);

function initAdmin() {
    initAuth();
    initAdminNav();
    checkAccess();
}

function checkAccess() {
    const user = getCurrentUser();
    const token = getToken();

    if (!user || !token || isTokenExpired(token) || !user.is_admin) {
        document.getElementById('adminLoading')?.classList.add('hidden');
        document.getElementById('adminContent')?.classList.add('hidden');
        document.getElementById('stateNoAccess')?.classList.remove('hidden');
        if (user) updateNavProfile(user);
        return;
    }

    updateNavProfile(user);
    document.getElementById('adminLoading')?.classList.add('hidden');
    document.getElementById('adminContent')?.classList.remove('hidden');

    // Load default section based on hash
    handleAdminHash();
    window.addEventListener('hashchange', handleAdminHash);
}

function handleAdminHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'usuarios') {
        showAdminSection('usuarios');
        loadUsers();
    } else if (hash === 'estadisticas') {
        showAdminSection('estadisticas');
        loadAdminStats();
    } else {
        showAdminSection('verificaciones');
        loadVerificationRequests();
    }
}

function showAdminSection(sectionId) {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`section-${sectionId}`)?.classList.remove('hidden');
    document.querySelectorAll('.admin-nav-link').forEach(l => l.classList.remove('active'));
    const link = document.querySelector(`.admin-nav-link[href="#${sectionId}"]`);
    if (link) link.classList.add('active');
}

function initAdminNav() {
    document.querySelectorAll('.admin-nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('href').replace('#', '');
            window.location.hash = section;
        });
    });
}

/* ═════════════════════════════════════════════════
   VERIFICACIONES
   ═════════════════════════════════════════════════ */

async function loadVerificationRequests() {
    const tbody = document.getElementById('verifTableBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="5" class="message">Cargando...</td></tr>';

    const filter = document.getElementById('verifFilter')?.value || 'pending';

    try {
        const res = await fetch(`/api/admin/verification-requests?status=${filter}`, {
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error();
        const requests = await res.json();

        if (!requests.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="message">No hay solicitudes.</td></tr>';
            return;
        }

        tbody.innerHTML = requests.map(r => `
            <tr>
                <td><strong>${r.name}</strong></td>
                <td>${r.email}</td>
                <td><span class="role-tag">${ROLE_LABELS[r.role] || r.role || 'Sin rol'}</span></td>
                <td><span class="vbadge vbadge-${r.level || 'basic'}">${LEVEL_LABELS[r.level] || r.level || 'Básico'}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="openVerifDetail(${r.user_id})">Revisar</button>
                </td>
            </tr>
        `).join('');
    } catch {
        tbody.innerHTML = '<tr><td colspan="5" class="message">Error al cargar solicitudes.</td></tr>';
    }
}

async function openVerifDetail(userId) {
    currentVerifUserId = userId;
    const modal = document.getElementById('verifDetailModal');
    const nameEl = document.getElementById('verifDetailName');
    const content = document.getElementById('verifDetailContent');
    const actions = document.getElementById('verifDetailActions');
    const msg = document.getElementById('verifDetailMsg');
    msg.textContent = '';

    content.innerHTML = '<p class="message">Cargando...</p>';
    actions.classList.add('hidden');
    modal.classList.remove('hidden');

    try {
        const res = await fetch(`/api/admin/verification-requests/${userId}`, {
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error();
        const data = await res.json();

        nameEl.textContent = data.user.name;

        let docsHtml = '';
        if (data.documents && data.documents.length) {
            docsHtml = data.documents.map(d => `
                <div class="vdoc-card" style="margin-bottom:0.5rem;">
                    <div class="vdoc-info">
                        <p class="vdoc-label">${DOC_TYPE_LABELS[d.doc_type] || d.doc_type}</p>
                        <span class="vdoc-status" style="color:${d.status === 'approved' ? '#10b981' : d.status === 'rejected' ? '#ef4444' : '#f59e0b'}">
                            ${STATUS_LABELS[d.status] || d.status}
                        </span>
                    </div>
                    <div class="vdoc-upload">
                        <a href="${d.file_path}" target="_blank" class="btn btn-sm btn-outline">Ver archivo</a>
                    </div>
                    ${d.notes ? `<p class="vdoc-notes">${d.notes}</p>` : ''}
                </div>
            `).join('');
        } else {
            docsHtml = '<p class="message">Sin documentos subidos.</p>';
        }

        content.innerHTML = `
            <div class="verif-detail-info">
                <p><strong>Email:</strong> ${data.user.email}</p>
                <p><strong>Rol:</strong> ${ROLE_LABELS[data.user.role] || data.user.role || 'Sin rol'}</p>
                <p><strong>Registrado:</strong> ${new Date(data.user.created_at).toLocaleDateString('es-PA')}</p>
                ${data.verification ? `<p><strong>Cedula:</strong> ${data.verification.cedula || 'No proporcionada'} ${data.verification.cedula_validated ? '(formato valido)' : '(formato no validado)'}</p>` : ''}
            </div>
            <div class="verif-detail-docs">
                <h3>Documentos</h3>
                ${docsHtml}
            </div>
        `;

        // Show actions only for pending requests
        const hasPending = data.documents && data.documents.some(d => d.status === 'pending');
        if (hasPending) {
            actions.classList.remove('hidden');
        } else {
            actions.classList.add('hidden');
        }
    } catch {
        content.innerHTML = '<p class="message">Error al cargar detalle.</p>';
    }
}

function closeVerifDetail() {
    document.getElementById('verifDetailModal').classList.add('hidden');
    currentVerifUserId = null;
}

async function approveVerification() {
    if (!currentVerifUserId) return;
    const notes = document.getElementById('verifAdminNotes')?.value || '';
    const msg = document.getElementById('verifDetailMsg');

    try {
        const res = await fetch(`/api/admin/verification-requests/${currentVerifUserId}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body: JSON.stringify({ notes })
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.message);
        showToast('Usuario verificado exitosamente.', 'success');
        closeVerifDetail();
        loadVerificationRequests();
    } catch (err) {
        msg.textContent = err.message || 'Error al aprobar.';
    }
}

async function rejectVerification() {
    if (!currentVerifUserId) return;
    const reason = document.getElementById('verifAdminNotes')?.value || '';
    const msg = document.getElementById('verifDetailMsg');

    if (!reason) {
        msg.textContent = 'Debes escribir un motivo de rechazo.';
        return;
    }

    try {
        const res = await fetch(`/api/admin/verification-requests/${currentVerifUserId}/reject`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body: JSON.stringify({ reason })
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.message);
        showToast('Solicitud rechazada.', 'success');
        closeVerifDetail();
        loadVerificationRequests();
    } catch (err) {
        msg.textContent = err.message || 'Error al rechazar.';
    }
}

/* ═════════════════════════════════════════════════
   USUARIOS
   ═════════════════════════════════════════════════ */

async function loadUsers() {
    const tbody = document.getElementById('userTableBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" class="message">Cargando...</td></tr>';

    const search = document.getElementById('userSearch')?.value || '';
    const role = document.getElementById('userRoleFilter')?.value || '';

    try {
        let url = '/api/admin/users';
        const params = [];
        if (search) params.push(`search=${encodeURIComponent(search)}`);
        if (role) params.push(`role=${encodeURIComponent(role)}`);
        if (params.length) url += '?' + params.join('&');

        const res = await fetch(url, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error();
        const users = await res.json();

        if (!users.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="message">No se encontraron usuarios.</td></tr>';
            return;
        }

        tbody.innerHTML = users.map(u => `
            <tr>
                <td>${u.id}</td>
                <td><strong>${u.name}</strong></td>
                <td>${u.email}</td>
                <td><span class="role-tag">${u.role || 'Sin rol'}</span></td>
                <td><span class="status-tag" style="color:${u.is_suspended ? '#ef4444' : '#10b981'}">${u.is_suspended ? 'Suspendido' : 'Activo'}</span></td>
                <td>${u.is_verified ? 'Si' : 'No'}</td>
                <td>${u.is_admin ? 'Si' : '-'}</td>
                <td class="admin-actions-cell">
                    ${!u.is_admin ? `
                        ${u.is_suspended
                            ? `<button class="btn btn-sm btn-outline" onclick="unsuspendUser(${u.id})">Reactivar</button>`
                            : `<button class="btn btn-sm btn-danger" onclick="suspendUser(${u.id})">Suspender</button>`
                        }
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    } catch {
        tbody.innerHTML = '<tr><td colspan="8" class="message">Error al cargar usuarios.</td></tr>';
    }
}

async function suspendUser(userId) {
    if (!confirm('Suspender este usuario? No podra iniciar sesion hasta que sea reactivado.')) return;
    try {
        const res = await fetch(`/api/admin/users/${userId}/suspend`, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error();
        showToast('Usuario suspendido.', 'success');
        loadUsers();
    } catch {
        showToast('Error al suspender.', 'error');
    }
}

async function unsuspendUser(userId) {
    if (!confirm('Reactivar este usuario?')) return;
    try {
        const res = await fetch(`/api/admin/users/${userId}/unsuspend`, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error();
        showToast('Usuario reactivado.', 'success');
        loadUsers();
    } catch {
        showToast('Error al reactivar.', 'error');
    }
}

/* ═════════════════════════════════════════════════
   ESTADISTICAS
   ═════════════════════════════════════════════════ */

async function loadAdminStats() {
    const container = document.getElementById('adminStats');
    if (!container) return;
    container.innerHTML = '<p class="message">Cargando...</p>';

    try {
        const res = await fetch('/api/admin/stats', { headers: getAuthHeaders() });
        if (!res.ok) throw new Error();
        const stats = await res.json();

        container.innerHTML = `
            <div class="stat-card">
                <p class="stat-number">${stats.total_users || 0}</p>
                <p class="stat-label">Usuarios totales</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.total_workers || 0}</p>
                <p class="stat-label">Trabajadores</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.total_clients || 0}</p>
                <p class="stat-label">Solicitantes</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.total_companies || 0}</p>
                <p class="stat-label">Empresas</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.verified_users || 0}</p>
                <p class="stat-label">Verificados</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.pending_verifications || 0}</p>
                <p class="stat-label">Pendientes revision</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.active_requests || 0}</p>
                <p class="stat-label">Solicitudes activas</p>
            </div>
            <div class="stat-card">
                <p class="stat-number">${stats.suspended_users || 0}</p>
                <p class="stat-label">Suspendidos</p>
            </div>
        `;
    } catch {
        container.innerHTML = '<p class="message">Error al cargar estadisticas.</p>';
    }
}

/* ═════════════════════════════════════════════════
   TOAST
   ═════════════════════════════════════════════════ */

function showToast(message, type) {
    const toast = document.getElementById('toastNotif');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast toast-${type || 'success'} toast-show`;
    setTimeout(() => {
        toast.classList.remove('toast-show');
    }, 3500);
}
