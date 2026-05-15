/**
 * js/profile.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Lógica completa de la página profile.html:
 *  - Mostrar encabezado con datos del usuario
 *  - Mostrar el formulario correcto según el rol
 *  - Guardar / cargar perfil desde el servidor
 *  - Tabs: Mi perfil / Actividad
 *  - Solicitudes de trabajo (clientes y empresas)
 * ─────────────────────────────────────────────────────────────
 */

/* ══════════════════════════════════════════════════════════════
   FETCH HELPER CON TIMEOUT
   ══════════════════════════════════════════════════════════════ */

function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
    return Promise.race([
        fetch(url, options),
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), timeoutMs)
        )
    ]);
}

/* ══════════════════════════════════════════════════════════════
   INICIALIZACIÓN
   ══════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {
    initAuth();
    initTabs();
    await initProfile();
    if (typeof initNotifications === 'function') initNotifications();
    if (typeof initReviews === 'function') initReviews();
});

async function initProfile() {
    showLoader();
    try {
        let user = getCurrentUser();

        if (!user || !getToken() || (typeof requireValidSession === 'function' && !requireValidSession())) {
            showState('stateNoLogin');
            updateProfileHeader(null);
            return;
        }

        try {
            const res = await fetchWithTimeout('/api/me', { headers: getAuthHeaders() });
            if (res.ok) {
                const serverUser = await res.json();
                const auth = getAuth() || { user: {} };
                auth.user = { ...auth.user, ...serverUser };
                setAuth(auth);
                user = auth.user;
            } else if (res.status === 401 || res.status === 403) {
                clearAuth();
                showState('stateNoLogin');
                updateProfileHeader(null);
                return;
            }
        } catch (err) {
            console.warn('[profile] No se pudo verificar sesión:', err.message);
        }

        if (!user.role) {
            showState('stateNoRole');
            updateProfileHeader(user);
            return;
        }

        updateProfileHeader(user);

        if (user.role === 'worker') {
            document.getElementById('statusControls').classList.remove('hidden');
            updateStatusPills(user.status || 'available');
        }

        const tabLabel = document.getElementById('tabActivityLabel');
        if (user.role === 'worker') tabLabel.textContent = 'Solicitudes recibidas';
        else tabLabel.textContent = 'Mis solicitudes';

        await Promise.allSettled([
            loadProfileForm(user),
            loadActivity(user),
        ]);

    // Cargar nivel de verificación y renderizar panel
    if (user.role === 'worker' || user.role === 'client') {
        await loadVerificationLevel();
        renderVerificationPanel(user);
        updateProfileVerifBadge(user);
    }
    } finally {
        hideLoader();
    }
}

/* ══════════════════════════════════════════════════════════════
   ENCABEZADO DE PERFIL
   ══════════════════════════════════════════════════════════════ */

function updateProfileHeader(user) {
    const avatarEl   = document.getElementById('profileAvatar');
    const statusEl   = document.getElementById('profileAvatarStatus');
    const roleEl     = document.getElementById('profileRoleLabel');
    const nameEl     = document.getElementById('profileName');
    const emailEl    = document.getElementById('profileEmail');

    if (!user) {
        nameEl.textContent  = 'Invitado';
        emailEl.textContent = '';
        roleEl.textContent  = '';
        avatarEl.innerHTML  = '?';
        return;
    }

    const initial = (user.name || '?')[0].toUpperCase();
    if (user.avatar_url) {
        const safeAvatar = user.avatar_url.replace(/['"]/g, '');
        avatarEl.innerHTML = `<img src="${safeAvatar}" alt="${escapeHtml(user.name || '')}">`;
    } else {
        avatarEl.textContent = initial;
        avatarEl.style.background = '#1a1a1a';
    }

    const status = user.status || 'available';
    const sc     = STATUS_CFG[status] || STATUS_CFG['available'];
    if (statusEl) {
        statusEl.style.background = sc.color;
        statusEl.title            = sc.label;
    }

    roleEl.textContent  = ROLE_LABELS[user.role] || (user.role ? user.role : 'Sin rol');
    nameEl.textContent  = user.name  || '—';
    emailEl.textContent = user.email || '';
}

/* ══════════════════════════════════════════════════════════════
   FORMULARIOS DE PERFIL
   ══════════════════════════════════════════════════════════════ */

async function loadProfileForm(user) {
    // Ocultar todos los formularios y estados vacíos
    ['stateNoLogin', 'stateNoRole', 'formWorker', 'formClient', 'formCompany']
        .forEach(id => document.getElementById(id)?.classList.add('hidden'));

    const formId = { worker: 'formWorker', client: 'formClient', company: 'formCompany' }[user.role];
    if (!formId) { showState('stateNoRole'); return; }

    document.getElementById(formId).classList.remove('hidden');

    // Registrar submit del formulario (clonar para evitar listeners duplicados)
    const formEl = document.getElementById(`${user.role}Form`);
    if (formEl) {
        formEl.replaceWith(formEl.cloneNode(true));
        const newForm = document.getElementById(`${user.role}Form`);
        newForm.addEventListener('submit', (e) => submitProfile(e, user.role));
    }

    // Intentar cargar datos guardados
    try {
        const res = await fetchWithTimeout(`/api/profile/${user.role}`, {
            headers: getAuthHeaders()
        });
        if (res.ok) {
            const data = await res.json();
            fillForm(user.role, data);
        }
    } catch { /* Sin datos previos, formulario vacío */ }
}

/** Rellena el formulario con datos existentes del servidor */
function fillForm(role, data) {
    if (role === 'worker') {
        setVal('wFullName',   data.full_name);
        setVal('wCedula',     data.cedula);
        setVal('wUniversity', data.university);
        setVal('wDegree',     data.degree);
        setVal('wWorkType',   data.work_type);
        setVal('wLocation',   data.location);
        setVal('wBio',        data.bio);
        setVal('wFacebook',   data.facebook);
        setVal('wInstagram',  data.instagram);
        setVal('wWhatsapp',   data.whatsapp);
    } else if (role === 'client') {
        setVal('cFullName',  data.full_name);
        setVal('cLocation',  data.location);
        setVal('cFacebook',  data.facebook);
        setVal('cInstagram', data.instagram);
        setVal('cWhatsapp',  data.whatsapp);
        if (data.work_needed) {
            toggleWorkNeeded(true);
            setVal('cWorkNeeded', data.work_needed);
            const yesRadio = document.querySelector('input[name="needWork"][value="yes"]');
            if (yesRadio) yesRadio.checked = true;
        }
    } else if (role === 'company') {
        setVal('coName',     data.company_name);
        setVal('coLocation', data.location);
        setVal('coService',  data.service_needed);
        setVal('coFacebook', data.facebook);
        setVal('coInstagram',data.instagram);
        setVal('coWhatsapp', data.whatsapp);
    }
}

function setVal(id, value) {
    const el = document.getElementById(id);
    if (el && value) el.value = value;
}

/** Envía el formulario al servidor */
async function submitProfile(event, role) {
    event.preventDefault();
    const form   = event.target;
    const msgId  = { worker: 'workerFormMsg', client: 'clientFormMsg', company: 'companyFormMsg' }[role];
    const msgEl  = document.getElementById(msgId);
    const btn    = form.querySelector('button[type="submit"]');

    msgEl.textContent  = '';
    msgEl.style.color  = '#ef4444';
    btn.disabled       = true;
    btn.textContent    = 'Guardando...';

    // Construir body según el rol
    let body = {};
    if (role === 'worker') {
        body = {
            full_name:  form.full_name.value.trim(),
            cedula:     form.cedula.value.trim()    || null,
            university: form.university.value.trim(),
            degree:     form.degree.value.trim(),
            work_type:  form.work_type.value,
            location:   form.location.value,
            bio:        form.bio.value.trim()        || null,
            facebook:   form.facebook.value.trim()   || null,
            instagram:  form.instagram.value.trim()  || null,
            whatsapp:   form.whatsapp.value.trim()   || null,
        };
    } else if (role === 'client') {
        body = {
            full_name:   form.full_name.value.trim(),
            location:    form.location.value,
            work_needed: form.work_needed?.value || null,
            facebook:    form.facebook.value.trim()  || null,
            instagram:   form.instagram.value.trim() || null,
            whatsapp:    form.whatsapp.value.trim()  || null,
        };
    } else if (role === 'company') {
        body = {
            company_name:   form.company_name.value.trim(),
            location:       form.location.value,
            service_needed: form.service_needed.value || null,
            facebook:       form.facebook.value.trim()  || null,
            instagram:      form.instagram.value.trim() || null,
            whatsapp:       form.whatsapp.value.trim()  || null,
        };
    }

    try {
        const res    = await fetch(`/api/profile/${role}`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify(body)
        });
        const result = await res.json();

        if (!res.ok) {
            msgEl.textContent = result.message || 'Error al guardar.';
        } else {
            msgEl.style.color = '#10b981';
            msgEl.textContent = 'Perfil guardado correctamente.';
            showToast('Perfil actualizado.', 'success');   // de auth.js
        }
    } catch {
        msgEl.textContent = 'Error de conexión. Intenta nuevamente.';
    }

    btn.disabled    = false;
    btn.textContent = 'Guardar perfil';
}

/* ══════════════════════════════════════════════════════════════
   SOLICITUDES DE TRABAJO (tab Actividad)
   ══════════════════════════════════════════════════════════════ */

async function loadActivity(user) {
    const grid    = document.getElementById('activityGrid');
    const title   = document.getElementById('activityTitle');
    const btnNew  = document.getElementById('btnNewRequest');

    if (user.role === 'worker') {
        title.textContent = 'Solicitudes recibidas';
    } else {
        title.textContent = 'Mis solicitudes';
        btnNew.classList.remove('hidden');
        // Registrar formulario de nueva solicitud
        document.getElementById('requestForm')
            ?.addEventListener('submit', submitNewRequest);
    }

    try {
        // Los trabajadores ven solicitudes entrantes, los demás ven sus propias
        const url = user.role === 'worker' ? '/api/requests/incoming' : '/api/requests';
        const res = await fetchWithTimeout(url, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error();

        const requests = await res.json();
        renderActivity(requests, grid, user.role);
    } catch {
        grid.innerHTML = '<p class="message">No se pudo cargar la actividad.</p>';
    }
}

function renderActivity(requests, grid, role) {
    if (!requests.length) {
        grid.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon"></span>
                <h2>Sin actividad aún</h2>
                <p>${role === 'worker'
                    ? 'Aún no has recibido solicitudes.'
                    : 'Publica una solicitud y los trabajadores te contactarán.'}</p>
            </div>`;
        return;
    }

    grid.innerHTML = '';
    requests.forEach(req => {
        const card = document.createElement('div');
        card.className = 'request-card';

        const statusCfg = {
            available:   { label: 'Disponible',       color: '#2563eb', bg: '#eff6ff' },
            in_progress: { label: 'En progreso',      color: '#d97706', bg: '#fffbeb' },
            completed:   { label: 'Completado',       color: '#059669', bg: '#ecfdf5' }
        }[req.status] || { label: req.status, color: '#64748b', bg: '#f1f5f9' };

        card.innerHTML = `
            <div class="req-top">
                <span class="req-status-badge"
                      style="background:${statusCfg.bg};color:${statusCfg.color};">
                    ${statusCfg.label}
                </span>
                <span class="req-type">${escapeHtml(req.work_type)}</span>
            </div>
            <h3 class="req-title">${escapeHtml(req.title)}</h3>
            <p class="req-desc">${escapeHtml(req.description)}</p>
            <div class="req-meta">
                <span>${escapeHtml(req.location)}</span>
                <span>${new Date(req.created_at).toLocaleDateString('es-PA', {day:'numeric',month:'short',year:'numeric'})}</span>
            </div>
            ${req.status !== 'completed' ? `
            <div class="req-actions">
                ${role === 'worker' && req.status === 'available' ? `
                    <button class="btn-req-action success" onclick="acceptRequestFromProfile(${req.id})">
                        Aceptar
                    </button>
                    <button class="btn-req-action danger" onclick="rejectRequestFromProfile(${req.id})">
                        Rechazar
                    </button>` : ''}
                ${role !== 'worker' ? `
                    ${req.status === 'available' ? `
                        <button class="btn-req-action" onclick="updateRequestStatus(${req.id},'in_progress')">
                            Marcar en progreso
                        </button>` : ''}
                    ${req.status === 'in_progress' ? `
                        <button class="btn-req-action success" onclick="updateRequestStatus(${req.id},'completed')">
                            Marcar completado
                        </button>` : ''}
                    <button class="btn-req-action danger" onclick="deleteRequest(${req.id})">
                        Eliminar
                    </button>` : ''}
            </div>` : ''}
        `;
        grid.appendChild(card);
    });
}

async function submitNewRequest(event) {
    event.preventDefault();
    const form  = event.target;
    const msgEl = document.getElementById('requestFormMsg');
    const btn   = form.querySelector('button[type="submit"]');

    msgEl.textContent = '';
    btn.disabled      = true;
    btn.textContent   = 'Publicando...';

    const body = {
        title:       form.title.value.trim(),
        work_type:   form.work_type.value,
        location:    form.location.value,
        description: form.description.value.trim()
    };

    try {
        const res    = await fetch('/api/requests', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify(body)
        });
        const result = await res.json();

        if (!res.ok) {
            if (res.status === 403) {
                showToast(result.message, 'error');
            }
            msgEl.textContent = result.message || 'Error al publicar.';
        } else {
            closeNewRequestModal();
            form.reset();
            showToast('Solicitud publicada.', 'success');
            await loadActivity(getCurrentUser());
        }
    } catch {
        msgEl.textContent = 'Error de conexión.';
    }

    btn.disabled    = false;
    btn.textContent = 'Publicar solicitud';
}

async function updateRequestStatus(id, status) {
    try {
        const res  = await fetch(`/api/requests/${id}`, {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify({ status })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('Estado actualizado.', 'success');

            // Si se completó y hay datos de reseña, abrir modal
            if (status === 'completed' && data.review?.worker_id) {
                openReviewModal(
                    data.review.worker_id,
                    data.review.id,
                    data.review.worker_name || 'Trabajador'
                );
                return; // loadActivity se refresca desde el modal tras enviar reseña
            }

            await loadActivity(getCurrentUser());
        }
    } catch { showToast('Error al actualizar.', 'error'); }
}

async function deleteRequest(id) {
    if (!confirm('¿Eliminar esta solicitud?')) return;
    try {
        const res = await fetch(`/api/requests/${id}`, {
            method:  'DELETE',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            showToast('Solicitud eliminada.', 'success');
            await loadActivity(getCurrentUser());
        }
    } catch { showToast('Error al eliminar.', 'error'); }
}

function openNewRequestModal()  { document.getElementById('requestModal').classList.remove('hidden'); }
function closeNewRequestModal() { document.getElementById('requestModal').classList.add('hidden'); }

/* ══════════════════════════════════════════════════════════════
   ESTADO DEL TRABAJADOR
   ══════════════════════════════════════════════════════════════ */

async function changeStatus(status) {
    try {
        const res = await fetch('/api/me/status', {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify({ status })
        });
        if (!res.ok) return;

        const auth = getAuth();
        if (!auth) return;
        auth.user.status = status;
        setAuth(auth);

        updateStatusPills(status);
        document.getElementById('profileAvatarStatus').style.background
            = STATUS_CONFIG[status].color;

        showToast(`Estado: ${STATUS_CFG[status].label}`, 'success');
    } catch { showToast('No se pudo actualizar.', 'error'); }
}

function updateStatusPills(activeStatus) {
    document.querySelectorAll('.status-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.status === activeStatus);
        const sc = STATUS_CFG[btn.dataset.status];
        if (btn.dataset.status === activeStatus) {
            btn.style.background    = sc.color;
            btn.style.color         = '#fff';
            btn.style.borderColor   = sc.color;
        } else {
            btn.style.background    = '';
            btn.style.color         = '';
            btn.style.borderColor   = '';
        }
    });
}

/* ══════════════════════════════════════════════════════════════
   FOTO DE PERFIL — Solo escaneo facial
   ══════════════════════════════════════════════════════════════ */

async function handleAvatarUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    showToast('Esta área es solo para el escaneo de su rostro. Usa la sección de Verificación de Identidad.', 'error');

    event.target.value = ''; // Reset input
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('avatarInput')?.addEventListener('change', handleAvatarUpload);
});

/* ══════════════════════════════════════════════════════════════
   HELPERS UI
   ══════════════════════════════════════════════════════════════ */

function showState(id) {
    ['stateNoLogin','stateNoRole','formWorker','formClient','formCompany']
        .forEach(s => document.getElementById(s)?.classList.add('hidden'));
    document.getElementById(id)?.classList.remove('hidden');
}

function toggleWorkNeeded(show) {
    const group = document.getElementById('workNeededGroup');
    group?.classList.toggle('hidden', !show);
    const select = document.getElementById('cWorkNeeded');
    if (select) select.required = show;
}

/* ══════════════════════════════════════════════════════════════
   TABS
   ══════════════════════════════════════════════════════════════ */

function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(`tab-${tab}`)?.classList.add('active');
        });
    });
}

/* ══════════════════════════════════════════════════════════
   TRABAJADOR: ACEPTAR / RECHAZAR DESDE PERFIL
   ══════════════════════════════════════════════════════════ */

async function acceptRequestFromProfile(requestId) {
    if (!confirm('¿Aceptar esta solicitud y comenzar el trabajo?')) return;
    if (typeof requireValidSession === 'function' && !requireValidSession()) return;
    try {
        const res = await fetch(`/api/requests/${requestId}/accept`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            showToast('¡Solicitud aceptada! Trabajo en progreso.', 'success');
            await loadActivity(getCurrentUser());
        } else {
            const result = await res.json();
            showToast(result.message || 'Error al aceptar.', 'error');
        }
    } catch {
        showToast('Error de conexión.', 'error');
    }
}

async function rejectRequestFromProfile(requestId) {
    if (!confirm('¿Rechazar esta solicitud?')) return;
    if (typeof requireValidSession === 'function' && !requireValidSession()) return;
    try {
        const res = await fetch(`/api/requests/${requestId}/reject`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (res.ok) {
            showToast('Solicitud rechazada.', 'success');
            await loadActivity(getCurrentUser());
        } else {
            const result = await res.json();
            showToast(result.message || 'Error al rechazar.', 'error');
        }
    } catch {
        showToast('Error de conexión.', 'error');
    }
}




