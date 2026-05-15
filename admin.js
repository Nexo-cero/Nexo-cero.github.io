/**
 * js/about.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Lógica de la página about.html:
 *  - Inicializa auth (menú de perfil en el nav)
 *  - Animaciones de scroll reveal
 *  - Contador animado de estadísticas en el hero
 * ─────────────────────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    if (typeof initNotifications === 'function') initNotifications();
    initScrollReveal();
    initCounters();
});

/* ══════════════════════════════════════════════════════════════
   SCROLL REVEAL
   Agrega clase .reveal a elementos y los anima al entrar
   en el viewport.
   ══════════════════════════════════════════════════════════════ */

function initScrollReveal() {
    // Elementos que se revelan al hacer scroll
    const targets = [
        '.what-card',
        '.why-pillar',
        '.timeline-item',
        '.about-content',
        '.about-quote',
        '.dark-section-header',
        '.timeline-header'
    ];

    targets.forEach(selector => {
        document.querySelectorAll(selector).forEach((el, idx) => {
            el.classList.add('reveal');
            // Agregar delay escalonado para grupos
            if (idx === 1) el.classList.add('reveal-delay-1');
            if (idx === 2) el.classList.add('reveal-delay-2');
            if (idx === 3) el.classList.add('reveal-delay-3');
        });
    });

    // Observer para activar animaciones
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target); // Solo animar una vez
                }
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════════════════════
   CONTADOR ANIMADO DE ESTADÍSTICAS EN EL HERO
   ══════════════════════════════════════════════════════════════ */

function initCounters() {
    const counters = document.querySelectorAll('.ah-stat-num');

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const el      = entry.target;
                const text    = el.textContent.trim();
                const isNum   = /^\d+/.test(text);

                if (!isNum) return; // "100%" o "Gratis" no se animan

                const numPart    = parseInt(text);
                const suffixPart = text.replace(/^\d+/, '');
                let   current    = 0;
                const duration   = 1200;
                const steps      = 40;
                const increment  = numPart / steps;
                const interval   = duration / steps;

                const timer = setInterval(() => {
                    current += increment;
                    if (current >= numPart) {
                        current = numPart;
                        clearInterval(timer);
                    }
                    el.textContent = Math.floor(current) + suffixPart;
                }, interval);

                observer.unobserve(el);
            });
        },
        { threshold: 0.5 }
    );

    counters.forEach(el => observer.observe(el));
}
