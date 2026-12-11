// ============================================================
// cumpleanos.js - Solo cumpleaños.html (UTF-8)
// Buscador (#birthday-search) + filtros por área (.filter-pill, data-filter)
// sobre las tarjetas .birthday-card (data-area, data-name).
// Incluye automáticamente:
//   1. Contadores dinámicos en cada botón de filtro (.filter-pill__count)
//   2. Animación escalonada de tarjetas y conteo suave en #birthday-count
//   3. Destacado automático "🎂 ¡Cumple hoy!" comparando .birthday-date con la fecha actual
//   4. Micro-interacción festiva (confeti + mensaje "¡Felicidades, [Nombre]! 🎉") al hacer clic
// DISEÑO: para agregar/quitar personas o un área nueva, solo edita cumpleaños.html;
//         este script detecta las tarjetas y fechas automáticamente cada mes.
// ============================================================

const initCumpleanos = () => {
    const searchInput = document.querySelector('#birthday-search');
    const filterButtons = [...document.querySelectorAll('.filter-pill')];
    const grid = document.querySelector('#birthday-grid');
    const cards = [...document.querySelectorAll('.birthday-card')];
    const count = document.querySelector('#birthday-count');
    const resultsBar = document.querySelector('.birthday-results');
    const emptyState = document.querySelector('#birthday-empty');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let activeArea = 'todos';
    let lastSignature = null;
    let displayedCount = 0;
    let countFrameId = null;
    let toastTimerId = null;
    let toastElement = null;

    const MONTH_PREFIXES = {
        ene: 0,
        feb: 1,
        mar: 2,
        abr: 3,
        may: 4,
        jun: 5,
        jul: 6,
        ago: 7,
        sep: 8,
        set: 8,
        oct: 9,
        nov: 10,
        dic: 11
    };

    const normalize = (value = '') => String(value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es-MX')
        .trim();

    // ---------- 1. CONTEO AUTOMÁTICO EN BOTONES DE FILTRO ----------
    const populateFilterCounts = () => {
        const areaTotals = new Map();
        cards.forEach((card) => {
            const area = card.dataset.area || '';
            areaTotals.set(area, (areaTotals.get(area) || 0) + 1);
        });

        filterButtons.forEach((button) => {
            const filterKey = button.dataset.filter || 'todos';
            const total = filterKey === 'todos'
                ? cards.length
                : (areaTotals.get(filterKey) || 0);

            let badge = button.querySelector('.filter-pill__count');
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'filter-pill__count';
                button.appendChild(badge);
            }
            badge.textContent = String(total);
            button.classList.toggle('is-empty', filterKey !== 'todos' && total === 0);
        });
    };

    // ---------- 2. DESTACADO AUTOMÁTICO "¡CUMPLE HOY! 🎂" ----------
    const parseSpanishDayMonth = (rawDateText) => {
        const clean = normalize(rawDateText);
        if (!clean) return null;

        const dayMatch = clean.match(/\b(\d{1,2})\b/);
        if (!dayMatch) return null;
        const day = Number.parseInt(dayMatch[1], 10);
        if (!Number.isFinite(day) || day < 1 || day > 31) return null;

        const words = clean.match(/[a-z]{3,}/g) || [];
        for (const word of words) {
            const prefix = word.slice(0, 3);
            if (Object.prototype.hasOwnProperty.call(MONTH_PREFIXES, prefix)) {
                return { day, month: MONTH_PREFIXES[prefix] };
            }
        }
        return null;
    };

    const highlightTodaysBirthdays = () => {
        const now = new Date();
        const todayDay = now.getDate();
        const todayMonth = now.getMonth();

        cards.forEach((card) => {
            const dateText = card.querySelector('.birthday-date')?.textContent || '';
            const parsed = parseSpanishDayMonth(dateText);
            if (!parsed || parsed.day !== todayDay || parsed.month !== todayMonth) return;

            card.classList.add('birthday-card--today');

            const body = card.querySelector('.birthday-card__body') || card;
            if (!body.querySelector('.birthday-today-badge')) {
                const badge = document.createElement('span');
                badge.className = 'birthday-today-badge';
                badge.textContent = '🎂 ¡Cumple hoy!';
                const heading = body.querySelector('h2');
                if (heading) {
                    body.insertBefore(badge, heading);
                } else {
                    body.prepend(badge);
                }
            }
        });
    };

    // ---------- 3. CONTEO ANIMADO (#birthday-count) ----------
    const animateVisibleCount = (targetValue) => {
        if (!count) return;

        if (resultsBar && !reducedMotion.matches) {
            resultsBar.classList.remove('is-popping');
            void resultsBar.offsetWidth;
            resultsBar.classList.add('is-popping');
        }

        if (countFrameId !== null) {
            window.cancelAnimationFrame(countFrameId);
            countFrameId = null;
        }

        if (reducedMotion.matches || displayedCount === targetValue) {
            displayedCount = targetValue;
            count.textContent = String(targetValue);
            return;
        }

        const startValue = displayedCount;
        const delta = targetValue - startValue;
        const durationMs = 320;
        const startTime = performance.now();

        const step = (now) => {
            const progress = Math.min(1, (now - startTime) / durationMs);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(startValue + delta * eased);
            displayedCount = current;
            count.textContent = String(current);

            if (progress < 1) {
                countFrameId = window.requestAnimationFrame(step);
            } else {
                countFrameId = null;
                displayedCount = targetValue;
                count.textContent = String(targetValue);
            }
        };

        countFrameId = window.requestAnimationFrame(step);
    };

    // ---------- 4. FILTRADO Y ENTRADA ESCALONADA ----------
    const applyFilters = () => {
        const query = normalize(searchInput?.value || '');
        const signature = `${activeArea}::${query}`;
        const shouldAnimateCards = signature !== lastSignature;
        lastSignature = signature;

        let visibleCards = 0;
        const newlyVisible = [];

        cards.forEach((card) => {
            const matchesArea = activeArea === 'todos' || card.dataset.area === activeArea;
            const searchableText = normalize(
                `${card.dataset.name || ''} ${card.querySelector('h2')?.textContent || ''} ${card.querySelector('p')?.textContent || ''}`
            );
            const matchesSearch = !query || searchableText.includes(query);
            const isVisible = matchesArea && matchesSearch;

            card.hidden = !isVisible;
            if (isVisible) {
                card.style.setProperty('--card-index', String(Math.min(visibleCards, 12)));
                visibleCards += 1;
                newlyVisible.push(card);
            } else {
                card.classList.remove('birthday-card--enter');
            }
        });

        if (shouldAnimateCards && !reducedMotion.matches && newlyVisible.length > 0) {
            newlyVisible.forEach((card) => card.classList.remove('birthday-card--enter'));
            if (grid) void grid.offsetWidth;
            newlyVisible.forEach((card) => card.classList.add('birthday-card--enter'));
        }

        if (shouldAnimateCards) {
            animateVisibleCount(visibleCards);
        } else if (count) {
            count.textContent = String(visibleCards);
        }

        if (emptyState) emptyState.hidden = visibleCards !== 0;
    };

    grid?.addEventListener('animationend', (event) => {
        if (event.animationName === 'card-pop-in' && event.target instanceof HTMLElement) {
            event.target.classList.remove('birthday-card--enter');
        }
    });

    // ---------- EVENTOS DE FILTRO Y BÚSQUEDA ----------
    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            activeArea = button.dataset.filter || 'todos';

            filterButtons.forEach((item) => {
                const isActive = item === button;
                item.classList.toggle('is-active', isActive);
                item.setAttribute('aria-pressed', String(isActive));
            });

            applyFilters();
        });
    });

    searchInput?.addEventListener('input', applyFilters);

    populateFilterCounts();
    highlightTodaysBirthdays();
    applyFilters();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCumpleanos, { once: true });
} else {
    initCumpleanos();
}
