/* ═══════════════════════════════════════════════════════════
   verification-ui.js — UI de verificación por niveles
   ═══════════════════════════════════════════════════════════ */

let currentVerifLevel = 0;

const VERIF_STEPS = [
    { level: 1, label: 'Escaneo Facial', desc: 'Toma una selfie que será tu foto de perfil', icon: '📸', action: 'Escanear rostro' },
    { level: 2, label: 'Cédula Frontal', desc: 'Escanea el frente de tu cédula para verificar tu identidad', icon: '🪪', action: 'Escaneary comprobar' },
    { level: 3, label: 'Cédula Reverso (QR)', desc: 'Escanea el código QR del reverso de tu cédula', icon: '📋', action: 'Escanear QR' },
    { level: 4, label: 'Récord Policial', desc: 'Toma foto de tu récord policivo para validación', icon: '📄', action: 'Escanear récord' },
];

async function loadVerificationLevel() {
    try {
        const res = await fetch('/api/verify/level', { headers: getAuthHeaders() });
        if (!res.ok) return 0;
        const data = await res.json();
        currentVerifLevel = data.level || 0;
        return currentVerifLevel;
    } catch {
        return 0;
    }
}

function renderVerificationPanel(user) {
    const section = document.getElementById('verificationPanel');
    if (!section) return;

    if (!user || !user.role || user.role === 'company') {
        section.innerHTML = '<p class="verif-disabled">La verificación está disponible para trabajadores y solicitantes.</p>';
        return;
    }

    const level = currentVerifLevel;

    let levelInfo = LEVELS[level] || LEVELS[0];
    let stars = getLevelStars(level);
    let badgeHtml = getLevelBadgeHtml(level);

    let stepsHtml = '';
    VERIF_STEPS.forEach((step, idx) => {
        const stepNum = idx + 1;
        const isCompleted = level >= step.level;
        const isActive = level === step.level - 1;
        const isLocked = level < step.level - 1;

        let actionBtn = '';
        if (isCompleted) {
            actionBtn = '<span class="verif-step-done">✓ Completado</span>';
        } else if (isActive) {
            actionBtn = `<button class="btn-scan" onclick="startVerifStep(${step.level})">${step.action}</button>`;
        } else {
            actionBtn = '<span class="verif-step-locked">🔒 Bloqueado</span>';
        }

        stepsHtml += `
            <div class="verif-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}">
                <div class="verif-step-icon">${isCompleted ? '✓' : step.icon}</div>
                <div class="verif-step-info">
                    <h4>${step.label}</h4>
                    <p>${step.desc}</p>
                </div>
                <div class="verif-step-action">${actionBtn}</div>
            </div>
        `;
    });

    // Admin verification (level 5)
    const adminCompleted = level >= 5;
    const adminActive = level >= 4 && !adminCompleted;
    const adminLocked = level < 4;
    let adminAction = '';
    if (adminCompleted) {
        adminAction = '<span class="verif-step-done">✓ Verificado por admin</span>';
    } else if (adminActive) {
        adminAction = '<span class="verif-step-pending">Esperando revisión del administrador</span>';
    } else {
        adminAction = '<span class="verif-step-locked">🔒 Completa nivel 4 primero</span>';
    }

    stepsHtml += `
        <div class="verif-step ${adminCompleted ? 'completed' : ''} ${adminActive ? 'active' : ''} ${adminLocked ? 'locked' : ''}">
            <div class="verif-step-icon">${adminCompleted ? '✓' : '🏆'}</div>
            <div class="verif-step-info">
                <h4>Verificación Administrativa</h4>
                <p>Un administrador revisa tus documentos y otorga el sello final</p>
            </div>
            <div class="verif-step-action">${adminAction}</div>
        </div>
    `;

    section.innerHTML = `
        <div class="verif-panel">
            <div class="verif-panel-header">
                <h3>🛡️ Verificación de Identidad</h3>
                <div>${badgeHtml}</div>
            </div>
            <div class="verif-panel-body">
                <p class="verif-current-level">
                    Nivel actual: <strong>${levelInfo.label}</strong> ${stars ? '(' + stars + ')' : ''}
                    · Prioridad en listados: <strong>${level > 0 ? 'Mayor' : 'Normal'}</strong>
                </p>
                <div class="verif-steps">${stepsHtml}</div>
            </div>
        </div>
    `;
}

function startVerifStep(stepLevel) {
    switch (stepLevel) {
        case 1:
            openFaceScanner('Escanea tu rostro — será tu foto de perfil', async (dataUrl) => {
                try {
                    showToast('Escaneando rostro...', 'success');
                    const res = await fetch('/api/verify/face-scan', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                        body: JSON.stringify({ image: dataUrl })
                    });
                    const result = await res.json();
                    if (!res.ok) throw new Error(result.message);

                    showToast('¡Rostro escaneado! Nivel 1 completado.', 'success');
                    currentVerifLevel = 1;

                    const user = getCurrentUser();
                    if (user) {
                        user.avatar_url = result.avatar_url;
                        const auth = getAuth();
                        auth.user = user;
                        setAuth(auth);
                        updateNavProfile(user);
                        updateProfileHeader(user);
                    }

                    await refreshVerification();
                } catch (err) {
                    showToast(err.message || 'Error al escanear rostro.', 'error');
                }
            });
            break;

        case 2:
            openOCRScanner('Escanea el FRENTE de tu cédula', async (ocrText) => {
                try {
                    showToast('Verificando cédula...', 'success');
                    const res = await fetch('/api/verify/cedula-front', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                        body: JSON.stringify({ match: true, ocrText: ocrText || null })
                    });
                    const result = await res.json();
                    if (!res.ok) throw new Error(result.message);

                    showToast(`¡${result.message}`, 'success');
                    currentVerifLevel = 2;
                    await refreshVerification();
                } catch (err) {
                    showToast(err.message || 'Error al verificar cédula.', 'error');
                }
            });
            break;

        case 3:
            openQRScanner('Escanea el código QR del REVERSO de tu cédula', async (qrData) => {
                try {
                    showToast('Verificando QR...', 'success');
                    const res = await fetch('/api/verify/cedula-back', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                        body: JSON.stringify({ qrData })
                    });
                    const result = await res.json();
                    if (!res.ok) {
                        if (result.qr_extracted) {
                            showToast(`QR leído: ${result.qr_extracted.name} — ${result.qr_extracted.cedula}`, 'success');
                        }
                        throw new Error(result.message);
                    }

                    showToast(`¡${result.message}`, 'success');
                    currentVerifLevel = 3;
                    await refreshVerification();
                } catch (err) {
                    showToast(err.message || 'Error al verificar QR.', 'error');
                }
            });
            break;

        case 4:
            openOCRScanner('Escanea tu RÉCORD POLICIVO', async (ocrText) => {
                if (!ocrText || ocrText.trim().length < 10) {
                    showToast('No se pudo leer el texto. Intenta con mejor iluminación.', 'error');
                    return;
                }
                try {
                    showToast('Verificando récord policivo...', 'success');
                    const res = await fetch('/api/verify/record', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                        body: JSON.stringify({ ocrText })
                    });
                    const result = await res.json();
                    if (!res.ok) throw new Error(result.message);

                    showToast(`¡${result.message}`, 'success');
                    currentVerifLevel = 4;
                    await refreshVerification();
                } catch (err) {
                    showToast(err.message || 'Error al verificar récord.', 'error');
                }
            });
            break;
    }
}

async function refreshVerification() {
    await loadVerificationLevel();
    const user = getCurrentUser();
    if (user) {
        renderVerificationPanel(user);
        updateProfileVerifBadge(user);
    }
}

function updateProfileVerifBadge(user) {
    const badgeEl = document.getElementById('profileVerifBadge');
    if (!badgeEl) return;
    if (!user) { badgeEl.innerHTML = ''; return; }

    const level = currentVerifLevel;
    const stars = getLevelStars(level);
    badgeEl.innerHTML = level > 0
        ? `<span class="level-badge l${level}">${stars} ${LEVELS[level]?.label || ''}</span>`
        : '';
}
