/**
 * js/nav.js  —  BoscasExpress v2.0
 * ─────────────────────────────────────────────────────────────
 * Navegación compartida para todas las páginas.
 * Inyecta el header y el menú móvil con hamburger.
 * Detecta la página activa automáticamente.
 * ─────────────────────────────────────────────────────────────
 */

const NAV_LINKS = [
    { label: 'Inicio',         href: 'index.html'     },
    { label: 'Quiénes somos',  href: 'about.html'     },
    { label: 'Directorio',     href: 'workers.html'   },
    { label: 'Empleos',        href: 'app.html'       },
    { label: 'Contacto',       href: 'app.html#contacto' },
];

/**
 * Detecta si un href corresponde a la página actual.
 */
function isActive(href) {
    const current = window.location.pathname.split('/').pop() || 'index.html';
    const page    = href.split('#')[0];
    return current === page;
}

/**
 * Inyecta el menú de navegación global en todos los headers.
 * Reemplaza el <nav> existente y agrega el menú hamburger.
 */
function initSharedNav() {
    const navEl = document.querySelector('.site-header nav, .about-header nav');
    if (!navEl) return;

    // Construir links del desktop
    navEl.innerHTML = NAV_LINKS.map(link => `
        <a href="${link.href}" class="${isActive(link.href) ? 'nav-current' : ''}">
            ${link.label}
        </a>
    `).join('');

    // Agregar botón hamburger si no existe
    if (!document.getElementById('navHamburger')) {
        const hamburger = document.createElement('button');
        hamburger.id        = 'navHamburger';
        hamburger.className = 'nav-hamburger';
        hamburger.setAttribute('aria-label', 'Abrir menú');
        hamburger.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;
        hamburger.addEventListener('click', toggleMobileMenu);

        const headerGrid = document.querySelector('.header-grid');
        if (headerGrid) headerGrid.appendChild(hamburger);
    }

    // Crear overlay del menú móvil si no existe
    if (!document.getElementById('mobileMenu')) {
        const menu = document.createElement('div');
        menu.id        = 'mobileMenu';
        menu.className = 'mobile-menu hidden';
        menu.innerHTML = `
            <div class="mobile-menu-inner">
                <button class="mobile-menu-close" onclick="toggleMobileMenu()">×</button>
                <nav class="mobile-nav">
                    ${NAV_LINKS.map(link => `
                        <a href="${link.href}"
                           class="mobile-nav-link ${isActive(link.href) ? 'active' : ''}">
                            ${link.label}
                        </a>
                    `).join('')}
                </nav>
                <div class="mobile-menu-auth" id="mobileAuthArea"></div>
            </div>
        `;
        document.body.appendChild(menu);

        // Cerrar al hacer clic en el overlay
        menu.addEventListener('click', (e) => {
            if (e.target === menu) toggleMobileMenu();
        });
    }
}

/**
 * Abre / cierra el menú móvil.
 */
function toggleMobileMenu() {
    const menu      = document.getElementById('mobileMenu');
    const hamburger = document.getElementById('navHamburger');
    if (!menu) return;

    const isOpen = !menu.classList.contains('hidden');
    menu.classList.toggle('hidden', isOpen);
    hamburger?.classList.toggle('open', !isOpen);
    document.body.style.overflow = isOpen ? '' : 'hidden';

    // Sincronizar botón de auth en menú móvil
    if (!isOpen) syncMobileAuth();
}

/**
 * Copia el área de autenticación al menú móvil.
 */
function syncMobileAuth() {
    const navArea    = document.getElementById('navAuthArea');
    const mobileAuth = document.getElementById('mobileAuthArea');
    if (navArea && mobileAuth) {
        mobileAuth.innerHTML = navArea.innerHTML;
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initSharedNav);
