/**
 * js/main.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Punto de entrada de app.html.
 * Inicializa todos los módulos y carga contenido público.
 * ─────────────────────────────────────────────────────────────
 */

async function initApp() {
    // 1. Auth: restaura sesión, registra formularios y modales
    initAuth();

    // 2. Cargar las 3 secciones del feed
    await Promise.all([
        renderClientRequestsPreview(),
        renderAvailableWorkersPreview(),
        renderCompanyRequestsPreview()
    ]);
}

document.addEventListener('DOMContentLoaded', initApp);
