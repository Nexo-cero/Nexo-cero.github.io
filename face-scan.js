const STATUS_CFG = {
    available:   { label: 'Disponible',    color: '#10b981', bg: '#ecfdf5' },
    busy:        { label: 'Ocupado',       color: '#f59e0b', bg: '#fffbeb' },
    unavailable: { label: 'No disponible', color: '#ef4444', bg: '#fef2f2' }
};

const ROLE_LABELS = {
    worker:  'Trabajador',
    client:  'Solicitante',
    company: 'Empresa'
};

const DOC_TYPES = {
    worker: [
        { type: 'cedula_front', label: 'Cedula (frente)', required: true },
        { type: 'cedula_back', label: 'Cedula (reverso)', required: true },
        { type: 'diploma', label: 'Diploma / Titulo', required: true },
        { type: 'record_policivo', label: 'Record policivo', required: false },
    ],
    client: [
        { type: 'cedula_front', label: 'Cedula (frente)', required: true },
    ],
    company: [
        { type: 'ruc', label: 'RUC / Aviso de operacion', required: true },
        { type: 'cedula_front', label: 'Cedula del representante', required: true },
    ]
};

const REQUEST_STATUS_CFG = {
    available:   { label: 'Disponible',       color: '#2563eb', bg: '#eff6ff' },
    in_progress: { label: 'En progreso',      color: '#d97706', bg: '#fffbeb' },
    completed:   { label: 'Completado',       color: '#059669', bg: '#ecfdf5' }
};

function buildStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        if (rating >= i)                             html += '<span class="star filled"></span>';
        else if (rating >= i - 0.5)                 html += '<span class="star half"></span>';
        else                         html += '<span class="star"></span>';
    }
    return html;
}

function avatarColor(id) {
    const colors = ['#2563eb','#7c3aed','#0891b2','#059669','#d97706','#dc2626','#db2777'];
    return colors[(id || 0) % colors.length];
}

const LEVELS = [
    { level: 0, label: 'Básico', badge: '', stars: '', color: '#94a3b8' },
    { level: 1, label: 'Scan Facial', badge: '★', stars: '★', color: '#c2410c' },
    { level: 2, label: 'Cédula Validada', badge: '★★', stars: '★★', color: '#15803d' },
    { level: 3, label: 'QR Verificado', badge: '★★★', stars: '★★★', color: '#1d4ed8' },
    { level: 4, label: 'Récord Verificado', badge: '★★★★', stars: '★★★★', color: '#6d28d9' },
    { level: 5, label: 'Verificado (Admin)', badge: '★★★★★', stars: '★★★★★', color: '#a16207' }
];

function getLevelBadgeHtml(level) {
    const lvl = LEVELS[level] || LEVELS[0];
    if (level === 0) return '';
    return `<span class="level-badge l${level}">${lvl.badge} ${lvl.label}</span>`;
}

function getLevelStars(level) {
    const lvl = LEVELS[level] || LEVELS[0];
    return lvl.stars;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

const CACHE_TTL = 30000;

const requestCache = new Map();

function cachedFetch(url, options = {}, ttl = CACHE_TTL) {
    const key = url + (options.method || 'GET') + JSON.stringify(options.body || '');
    const cached = requestCache.get(key);
    if (cached && Date.now() - cached.timestamp < ttl) {
        return Promise.resolve(cached.data);
    }
    return fetch(url, options).then(res => {
        const clone = res.clone();
        return clone.json().then(data => {
            requestCache.set(key, { data, timestamp: Date.now() });
            if (requestCache.size > 50) {
                const firstKey = requestCache.keys().next().value;
                requestCache.delete(firstKey);
            }
            return data;
        }).catch(() => res);
    });
}

function invalidateCache(prefix) {
    if (!prefix) { requestCache.clear(); return; }
    for (const key of requestCache.keys()) {
        if (key.startsWith(prefix)) requestCache.delete(key);
    }
}
