/**
 * js/reviews.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Sistema de reseñas y calificaciones:
 *  - Modal con estrellas interactivas (1-5)
 *  - Comentario opcional
 *  - Verificación de reseña duplicada
 *  - Sección "Trabajos completados" en profile.html
 *  - Muestra reseñas recibidas en perfil de trabajador
 * ─────────────────────────────────────────────────────────────
 */

/* ══════════════════════════════════════════════════════════════
   MODAL DE RESEÑA
   ══════════════════════════════════════════════════════════════ */

let currentReviewData = null;  // { workerId, jobRequestId, workerName }
let selectedRating    = 0;

/**
 * Abre el modal de reseña para un trabajo completado.
 * @param {number} workerId      - ID del trabajador a calificar
 * @param {number} jobRequestId  - ID de la solicitud completada
 * @param {string} workerName    - Nombre del trabajador
 */
async function openReviewModal(workerId, jobRequestId, workerName) {
    // Verificar si ya dejó una reseña para este trabajo
    try {
        const res  = await fetch(`/api/reviews/check/${workerId}/${jobRequestId}`,
                                 { headers: getAuthHeaders() });
        const data = await res.json();

        if (data.already_reviewed) {
            showToast('Ya dejaste una reseña para este trabajo.', 'error');
            return;
        }
    } catch { /* continuar si falla la verificación */ }

    currentReviewData = { workerId, jobRequestId, workerName };
    selectedRating    = 0;

    // Resetear estrellas y formulario
    updateStarDisplay(0);
    document.getElementById('reviewComment').value  = '';
    document.getElementById('reviewFormMsg').textContent = '';
    document.getElementById('reviewWorkerName').textContent = workerName;
    document.getElementById('reviewRatingLabel').textContent = 'Selecciona una calificación';
    document.getElementById('btnSubmitReview').disabled = true;

    document.getElementById('reviewModal').classList.remove('hidden');
}

function closeReviewModal() {
    document.getElementById('reviewModal').classList.add('hidden');
    currentReviewData = null;
    selectedRating    = 0;
}

/* ── Estrellas interactivas ─────────────────────────────────── */

const RATING_LABELS = {
    1: '😞 Muy malo',
    2: '😐 Regular',
    3: '🙂 Bueno',
    4: '😊 Muy bueno',
    5: '🌟 Excelente'
};

function initStarInteractions() {
    const stars = document.querySelectorAll('.review-star');
    if (!stars.length) return;

    stars.forEach(star => {
        const val = parseInt(star.dataset.value);

        // Hover → iluminar hasta esa estrella
        star.addEventListener('mouseenter', () => updateStarDisplay(val, true));
        star.addEventListener('mouseleave', () => updateStarDisplay(selectedRating));

        // Click → seleccionar calificación
        star.addEventListener('click', () => {
            selectedRating = val;
            updateStarDisplay(val);
            document.getElementById('reviewRatingLabel').textContent = RATING_LABELS[val];
            document.getElementById('btnSubmitReview').disabled = false;
        });
    });
}

function updateStarDisplay(rating, isHover = false) {
    document.querySelectorAll('.review-star').forEach(star => {
        const val = parseInt(star.dataset.value);
        star.classList.toggle('active',  val <= rating);
        star.classList.toggle('hover',   val <= rating && isHover);
    });
}

/* ── Enviar reseña ──────────────────────────────────────────── */

async function submitReview(event) {
    event.preventDefault();
    if (!currentReviewData || selectedRating === 0) return;

    const btn   = document.getElementById('btnSubmitReview');
    const msgEl = document.getElementById('reviewFormMsg');

    btn.disabled    = true;
    btn.textContent = 'Guardando...';
    msgEl.textContent = '';

    const comment = document.getElementById('reviewComment').value.trim();

    try {
        const res    = await fetch('/api/reviews', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body:    JSON.stringify({
                worker_id:      currentReviewData.workerId,
                job_request_id: currentReviewData.jobRequestId,
                rating:         selectedRating,
                comment:        comment || null
            })
        });
        const result = await res.json();

        if (!res.ok) {
            msgEl.style.color = '#ef4444';
            msgEl.textContent = result.message || 'Error al guardar la reseña.';
        } else {
            closeReviewModal();
            showToast(`¡Reseña enviada! Calificaste con ${selectedRating}`, 'success');

            // Refrescar la sección de completados si existe
            if (typeof loadCompletedJobs === 'function') loadCompletedJobs();
        }
    } catch {
        msgEl.style.color = '#ef4444';
        msgEl.textContent = 'Error de conexión. Intenta nuevamente.';
    }

    btn.disabled    = false;
    btn.textContent = 'Publicar reseña';
}

/* ══════════════════════════════════════════════════════════════
   SECCIÓN: TRABAJOS COMPLETADOS (en profile.html)
   ══════════════════════════════════════════════════════════════ */

/**
 * Carga y renderiza los trabajos completados donde el usuario
 * puede dejar o ya dejó una reseña. Solo visible para clientes/empresas.
 */
async function loadCompletedJobs() {
    const section = document.getElementById('completedJobsSection');
    const grid    = document.getElementById('completedJobsGrid');
    if (!section || !grid) return;

    const user = getCurrentUser();
    if (!user || user.role === 'worker') {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    grid.innerHTML = '<p class="message">Cargando...</p>';

    try {
        const res  = await fetch('/api/requests/completed', { headers: getAuthHeaders() });
        if (!res.ok) throw new Error();
        const jobs = await res.json();

        if (!jobs.length) {
            grid.innerHTML = `
                <div class="completed-empty">
                    <span>✅</span>
                    <p>Aquí aparecerán los trabajos completados donde podrás dejar tu reseña.</p>
                </div>`;
            return;
        }

        grid.innerHTML = '';
        for (const job of jobs) {
            const alreadyReviewed = !!job.review_id;

            const card = document.createElement('div');
            card.className = 'completed-card';

            const fecha = new Date(job.updated_at || job.created_at)
                .toLocaleDateString('es-PA', { day:'numeric', month:'short', year:'numeric' });

            const workerName = job.worker_full_name || job.worker_name || '';

            card.innerHTML = `
                <div class="completed-card-top">
                    <div>
                        <p class="completed-work-type">${escapeHtml(job.work_type || '')}</p>
                        <h4 class="completed-title">${escapeHtml(job.title)}</h4>
                        <p class="completed-worker">
                            ${escapeHtml(workerName)}
                        </p>
                    </div>
                    <span class="completed-date">${fecha}</span>
                </div>
                ${alreadyReviewed
                    ? `<div class="review-done-badge">✓ Reseña enviada</div>`
                    : `<button class="btn-leave-review" data-worker-id="${job.worker_user_id}" data-job-id="${job.id}" data-worker-name="${escapeHtml(workerName)}">
                            Dejar reseña
                        </button>`
                }
            `;

            if (!alreadyReviewed) {
                card.querySelector('.btn-leave-review').addEventListener('click', function() {
                    openReviewModal(
                        parseInt(this.dataset.workerId),
                        parseInt(this.dataset.jobId),
                        this.dataset.workerName
                    );
                });
            }

            grid.appendChild(card);
        }
    } catch {
        grid.innerHTML = '<p class="message">No se pudo cargar los trabajos completados.</p>';
    }
}

/* ══════════════════════════════════════════════════════════════
   RESEÑAS RECIBIDAS (en profile.html — para trabajadores)
   ══════════════════════════════════════════════════════════════ */

async function loadMyReviews() {
    const section = document.getElementById('myReviewsSection');
    const list    = document.getElementById('myReviewsList');
    if (!section || !list) return;

    const user = getCurrentUser();
    if (!user || user.role !== 'worker') {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    list.innerHTML = '<p class="message">Cargando reseñas...</p>';

    try {
        const res     = await fetch(`/api/reviews/${user.id}`);
        if (!res.ok) throw new Error();
        const reviews = await res.json();

        if (!reviews.length) {
            list.innerHTML = '<p class="reviews-empty">Aún no tienes reseñas. ¡Completa trabajos para recibirlas!</p>';
            return;
        }

        // Calcular promedio
        const avg = (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1);
        const starsHTML = buildReviewStars(parseFloat(avg));

        list.innerHTML = `
            <div class="reviews-summary">
                <div class="reviews-avg-score">${avg}</div>
                <div>
                    <div class="stars-row">${starsHTML}</div>
                    <p class="reviews-count">${reviews.length} reseña${reviews.length !== 1 ? 's' : ''}</p>
                </div>
            </div>
            <div class="reviews-list-items" id="reviewsListItems"></div>
        `;

        const itemsContainer = document.getElementById('reviewsListItems');
        reviews.forEach(r => {
            const item = document.createElement('div');
            item.className = 'review-list-item';
            const fecha = new Date(r.created_at).toLocaleDateString('es-PA',
                { day: 'numeric', month: 'short', year: 'numeric' });
            item.innerHTML = `
                <div class="rli-top">
                    <div class="rli-avatar">${(r.reviewer_name || '?')[0].toUpperCase()}</div>
                    <div class="rli-info">
                        <p class="rli-name">${r.reviewer_name || 'Usuario'}</p>
                        <div class="stars-row small">${buildReviewStars(r.rating)}</div>
                    </div>
                    <span class="rli-date">${fecha}</span>
                </div>
                ${r.comment ? `<p class="rli-comment">"${r.comment}"</p>` : ''}
            `;
            itemsContainer.appendChild(item);
        });

    } catch {
        list.innerHTML = '<p class="message">No se pudieron cargar las reseñas.</p>';
    }
}

/** Construye HTML de estrellas estáticas */
function buildReviewStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        if      (rating >= i)                        html += '<span class="rstar filled"></span>';
        else if (rating >= i - 0.5)                  html += '<span class="rstar half"></span>';
        else                          html += '<span class="rstar"></span>';
    }
    return html;
}

// Aliased for backward compat — use buildStars from constants.js for new code

/* ══════════════════════════════════════════════════════════════
   INICIALIZACIÓN
   ══════════════════════════════════════════════════════════════ */

function initReviews() {
    // Registrar formulario del modal
    document.getElementById('reviewForm')
        ?.addEventListener('submit', submitReview);

    // Cerrar modal
    document.getElementById('btnCloseReview')
        ?.addEventListener('click', closeReviewModal);

    // Cerrar con clic en overlay
    document.getElementById('reviewModal')
        ?.addEventListener('click', function(e) {
            if (e.target === this) closeReviewModal();
        });

    // Iniciar interacciones de estrellas
    initStarInteractions();

    // Cargar secciones según rol
    loadCompletedJobs();
    loadMyReviews();
}
