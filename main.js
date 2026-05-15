/**
 * js/loader.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Indicador de carga entre páginas y scroll suave.
 * ─────────────────────────────────────────────────────────────
 */

/* ── Indicador de carga ─────────────────────────────────────── */

function showLoader() {
    const existing = document.getElementById('pageLoader');
    if (existing) return;
    const loader = document.createElement('div');
    loader.id        = 'pageLoader';
    loader.className = 'page-loader';
    document.body.appendChild(loader);
}

function hideLoader() {
    document.getElementById('pageLoader')?.remove();
}

// Mostrar loader al salir de la página
document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    // Solo para links internos que cambian de página (no anclas)
    if (
        href &&
        !href.startsWith('#') &&
        !href.startsWith('http') &&
        !href.startsWith('mailto') &&
        !href.startsWith('tel') &&
        !href.startsWith('javascript')
    ) {
        showLoader();
    }
});

// Ocultar loader cuando la página termina de cargar
window.addEventListener('load', hideLoader);

/* ── Scroll suave para anclas ───────────────────────────────── */

document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;

    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Offset para el header sticky
    setTimeout(() => {
        const offset = 80;
        const top    = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
    }, 10);
});

/* ── Resaltar sección activa al hacer scroll ────────────────── */

function initScrollSpy() {
    const sections = document.querySelectorAll('section[id]');
    if (!sections.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const id = entry.target.id;
                document.querySelectorAll(`nav a[href="#${id}"]`).forEach(a => {
                    document.querySelectorAll('nav a').forEach(l => l.classList.remove('nav-current'));
                    a.classList.add('nav-current');
                });
            });
        },
        { threshold: 0.4, rootMargin: '-80px 0px 0px 0px' }
    );

    sections.forEach(s => observer.observe(s));
}

document.addEventListener('DOMContentLoaded', initScrollSpy);
