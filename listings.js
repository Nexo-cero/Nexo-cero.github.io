/**
 * js/landing.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Lógica exclusiva de la página de inicio (index.html).
 *
 * - Si el usuario ya tiene sesión → botón dice "Continuar como X"
 *   y redirige al dashboard.
 * - Si no tiene sesión → redirige a app.html#login.
 * ─────────────────────────────────────────────────────────────
 */

function hasActiveSession() {
    const auth = getAuth();
    return !!(auth && auth.token && auth.user);
}

/**
 * Manejador del botón "¡Empieza ya!".
 * Función global llamada desde el onclick del HTML.
 */
function handleStart() {
    if (hasActiveSession()) {
        window.location.href = 'app.html#dashboard';
    } else {
        window.location.href = 'about.html';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const btnStart = document.getElementById('btnStart');
    if (!btnStart) return;

    if (hasActiveSession()) {
        const auth = getAuth();
        const nombre = auth?.user?.name || 'usuario';
        const btnText = btnStart.querySelector('.btn-launch-text');
        if (btnText) btnText.textContent = `Continuar como ${nombre}`;
    }
});