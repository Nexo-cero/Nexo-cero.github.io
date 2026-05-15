/**
 * js/home-activity.js — BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Carga las 3 actividades más recientes para index.html
 * (solicitudes, publicaciones y perfiles de trabajadores)
 * ─────────────────────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', loadRecentActivity);

async function loadRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;

    try {
        const res = await fetch('/api/recent-activity');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const activities = await res.json();

        container.innerHTML = '';

        if (activities.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No hay actividad reciente.</p>';
            return;
        }

        activities.forEach(activity => {
            const card = document.createElement('div');

            if (activity.type === 'request') {
                card.className = 'request-preview-card';
                card.innerHTML = `
                    <span class="card-source">${escapeHtml(activity.label)}</span>
                    <h3>${escapeHtml(activity.title)}</h3>
                    <p>${escapeHtml(activity.description?.substring(0, 100) || '')}</p>
                    <div class="card-meta">
                        <span class="card-type">${escapeHtml(activity.work_type || '')}</span>
                        <span>${escapeHtml(activity.location || '')}</span>
                    </div>
                `;
            } else if (activity.type === 'listing') {
                card.className = 'company-preview-card';
                card.innerHTML = `
                    <span class="card-source">${escapeHtml(activity.label)}</span>
                    <h3>${escapeHtml(activity.title)}</h3>
                    <p>${escapeHtml(activity.description?.substring(0, 100) || '')}</p>
                    <div class="card-meta">
                        <span class="card-type">${escapeHtml(activity.author_name || '')}</span>
                        <span>${escapeHtml(activity.location || '')}</span>
                    </div>
                `;
            } else {
                card.className = 'worker-preview-card';
                const initial = (activity.author_name || '?')[0].toUpperCase();
                const avgRating = parseFloat(activity.avg_rating || 0).toFixed(1);
                const starsHTML = buildStars(activity.avg_rating || 0);
                const reviewCount = activity.review_count || 0;
                card.innerHTML = `
                    <span class="card-source">Disponible</span>
                    <div class="worker-preview-top">
                        <div class="worker-preview-avatar">${initial}</div>
                        <div class="worker-preview-info">
                            <p class="worker-preview-name">${escapeHtml(activity.author_name || '')}</p>
                            <span class="worker-preview-type">${escapeHtml(activity.work_type || '')}</span>
                            <p class="worker-preview-location">${escapeHtml(activity.location || '')}</p>
                        </div>
                    </div>
                    <p class="worker-preview-bio">${escapeHtml(activity.bio || 'Profesional en ' + (activity.work_type || '') + '.')}</p>
                    <div class="worker-preview-footer">
                        <div class="worker-preview-rating">
                            <div class="stars">${starsHTML}</div>
                            <span class="rating-val">${avgRating}</span>
                            <span style="font-size:0.65rem;color:#3a3a3a;">(${reviewCount})</span>
                        </div>
                    </div>
                `;
            }

            container.appendChild(card);
        });
    } catch (err) {
        console.error('[home-activity] Error:', err);
        container.innerHTML = '<p style="color:#f87171;">Error al cargar la actividad reciente.</p>';
    }
}

// Uses buildStars and escapeHtml from constants.js
