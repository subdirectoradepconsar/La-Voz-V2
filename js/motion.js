// ============================================================================
// motion.js - ARQUITECTURA DE MOVIMIENTO, PROGRESO Y MICRO-INTERACCIONES
// Se carga al final de <body> en las 8 páginas de La Voz CONSAR V2.
// Incluye:
//   1. Acento dinámico por página (--motion-accent en :root)
//   2. Barra de progreso de lectura + .header--scrolled + botón "Volver arriba"
//   3. Scroll-reveal coreografiado con seguridad progresiva (fallback 1800ms)
//   4. Brillo interactivo (spotlight) siguiendo el cursor en tarjetas
//   5. Contador automático de cifras destacadas (formato es-MX)
// ============================================================================

(() => {
    const root = document.documentElement;
    const body = document.body;
    if (!body) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const isIndexPage = body.classList.contains('page-index');

    // ---------- 1. ACENTO DINÁMICO POR SECCIÓN ----------
    const PAGE_ACCENTS = {
        'page-index': { hex: '#12a795', rgb: '18, 167, 149' },
        'page-accion': { hex: '#e11d48', rgb: '225, 29, 72' },
        'page-brujula': { hex: '#3b82f6', rgb: '59, 130, 246' },
        'page-tiempo': { hex: '#f59e0b', rgb: '245, 158, 11' },
        'page-crecimiento': { hex: '#22c55e', rgb: '34, 197, 94' },
        'page-humor': { hex: '#f97316', rgb: '249, 115, 22' },
        'page-conexion': { hex: '#a855f7', rgb: '168, 85, 247' },
        'page-cumpleanos': { hex: '#10b981', rgb: '16, 185, 129' }
    };

    for (const [pageClass, palette] of Object.entries(PAGE_ACCENTS)) {
        if (body.classList.contains(pageClass)) {
            root.style.setProperty('--motion-accent', palette.hex);
            root.style.setProperty('--motion-accent-rgb', palette.rgb);
            break;
        }
    }

    // ---------- 1B. ANIMACIÓN DE CARGA TIPO SKELETON ----------
    if (!reducedMotionQuery.matches) {
        const skeleton = document.createElement('div');
        skeleton.className = 'page-skeleton';
        skeleton.setAttribute('aria-hidden', 'true');

        if (isIndexPage) {
            skeleton.innerHTML =
                '<div class="page-skeleton__inner">' +
                    '<div class="page-skeleton__hero">' +
                        '<div class="sk-block page-skeleton__hero-media"></div>' +
                        '<div class="page-skeleton__hero-copy">' +
                            '<div class="sk-block sk-pill page-skeleton__hero-year"></div>' +
                            '<div class="sk-block page-skeleton__hero-title"></div>' +
                            '<div class="sk-block sk-pill page-skeleton__hero-edition"></div>' +
                            '<div class="sk-block sk-pill page-skeleton__hero-cta"></div>' +
                        '</div>' +
                        '<div class="sk-block page-skeleton__hero-media"></div>' +
                    '</div>' +
                '</div>';
        } else {
            skeleton.innerHTML =
                '<div class="page-skeleton__inner page-skeleton__article">' +
                    '<div class="page-skeleton__article-header">' +
                        '<div class="sk-block sk-pill page-skeleton__kicker"></div>' +
                        '<div class="sk-block page-skeleton__heading"></div>' +
                        '<div class="sk-block sk-pill page-skeleton__deck"></div>' +
                    '</div>' +
                    '<div class="page-skeleton__card">' +
                        '<div class="page-skeleton__lines">' +
                            '<div class="sk-block page-skeleton__line page-skeleton__line--lg"></div>' +
                            '<div class="sk-block page-skeleton__line"></div>' +
                            '<div class="sk-block page-skeleton__line page-skeleton__line--md"></div>' +
                            '<div class="sk-block page-skeleton__line"></div>' +
                            '<div class="sk-block page-skeleton__line page-skeleton__line--sm"></div>' +
                        '</div>' +
                        '<div class="sk-block page-skeleton__media"></div>' +
                    '</div>' +
                '</div>';
        }

        body.appendChild(skeleton);

        const MIN_VISIBLE_MS = 600;
        const startTime = performance.now();
        let dismissed = false;

        const dismissSkeleton = () => {
            if (dismissed) return;
            dismissed = true;
            const elapsed = performance.now() - startTime;
            const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

            window.setTimeout(() => {
                skeleton.classList.add('is-hidden');
                window.setTimeout(() => skeleton.remove(), 460);
            }, remaining);
        };

        if (document.readyState === 'complete') {
            dismissSkeleton();
        } else {
            window.addEventListener('load', dismissSkeleton, { once: true });
            window.setTimeout(dismissSkeleton, 1800);
        }
    }

    // ---------- 1C. EFECTO WAVE EN TÍTULO DE PORTADA (#edition-title) ----------
    if (isIndexPage && !reducedMotionQuery.matches) {
        const editionTitle = document.getElementById('edition-title');
        if (editionTitle && !editionTitle.dataset.waveReady) {
            const rawText = (editionTitle.textContent || '').trim();
            if (rawText) {
                editionTitle.dataset.waveReady = 'true';
                editionTitle.setAttribute('aria-label', rawText);
                editionTitle.textContent = '';

                Array.from(rawText).forEach((char, idx) => {
                    const span = document.createElement('span');
                    span.className = 'wave-letter';
                    span.setAttribute('aria-hidden', 'true');
                    span.style.setProperty('--wave-i', String(idx));
                    span.textContent = char === ' ' ? '\u00A0' : char;
                    editionTitle.appendChild(span);
                });
            }
        }
    }

    // ---------- 2. HEADER CON SCROLL, BARRA DE LECTURA Y VOLVER ARRIBA ----------
    const header = document.querySelector('.header');
    let progressBar = null;
    let backToTopBtn = null;
    let ringProgressCircle = null;
    const RING_CIRCUMFERENCE = 125.66; // 2 * Math.PI * 20

    if (!isIndexPage) {
        // Inyectar barra superior de progreso de lectura
        let progressContainer = document.querySelector('.reading-progress');
        if (!progressContainer) {
            progressContainer = document.createElement('div');
            progressContainer.className = 'reading-progress';
            progressContainer.setAttribute('aria-hidden', 'true');

            progressBar = document.createElement('span');
            progressBar.className = 'reading-progress__bar';
            progressContainer.appendChild(progressBar);
            body.prepend(progressContainer);
        } else {
            progressBar = progressContainer.querySelector('.reading-progress__bar');
        }

        // Inyectar botón flotante "Volver arriba"
        backToTopBtn = document.querySelector('.back-to-top');
        if (!backToTopBtn) {
            backToTopBtn = document.createElement('button');
            backToTopBtn.className = 'back-to-top';
            backToTopBtn.type = 'button';
            backToTopBtn.setAttribute('aria-label', 'Volver arriba');
            backToTopBtn.setAttribute('title', 'Volver arriba');
            backToTopBtn.innerHTML =
                '<svg class="back-to-top__ring" viewBox="0 0 44 44" aria-hidden="true">' +
                    '<circle class="back-to-top__ring-track" cx="22" cy="22" r="20"></circle>' +
                    '<circle class="back-to-top__ring-progress" cx="22" cy="22" r="20"></circle>' +
                '</svg>' +
                '<svg class="back-to-top__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<path d="M12 19V5"></path>' +
                    '<path d="m5 12 7-7 7 7"></path>' +
                '</svg>';
            body.appendChild(backToTopBtn);
        }
        ringProgressCircle = backToTopBtn.querySelector('.back-to-top__ring-progress');

        backToTopBtn.addEventListener('click', () => {
            if (reducedMotionQuery.matches) {
                window.scrollTo(0, 0);
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    }

    let scrollTicking = false;
    const syncScrollUI = () => {
        scrollTicking = false;
        const scrollY = window.scrollY || window.pageYOffset || 0;

        if (header) {
            header.classList.toggle('header--scrolled', scrollY > 18);
        }

        if (!isIndexPage) {
            const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
            const ratio = maxScroll > 4 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

            if (progressBar) {
                progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
            }

            if (ringProgressCircle) {
                const offset = RING_CIRCUMFERENCE * (1 - ratio);
                ringProgressCircle.style.strokeDashoffset = offset.toFixed(2);
            }

            if (backToTopBtn) {
                backToTopBtn.classList.toggle('is-visible', scrollY > 420);
            }
        }
    };

    const requestScrollSync = () => {
        if (!scrollTicking) {
            scrollTicking = true;
            window.requestAnimationFrame(syncScrollUI);
        }
    };

    window.addEventListener('scroll', requestScrollSync, { passive: true });
    window.addEventListener('resize', requestScrollSync, { passive: true });
    window.addEventListener('load', requestScrollSync, { once: true });

    if (!isIndexPage && 'ResizeObserver' in window) {
        const bodyResizeObserver = new ResizeObserver(requestScrollSync);
        bodyResizeObserver.observe(body);
    }

    syncScrollUI();

    // ---------- 3. SCROLL-REVEAL COREOGRAFIADO (SEGURO CON STICKY) ----------
    // Contenedores con position: sticky o ancestros estructurales que JAMÁS deben tocarse:
    const FORBIDDEN_REVEAL_SELECTOR = [
        '.action-card',
        '.action-layout',
        '.action-aside',
        '.compass-card',
        '.compass-layout',
        '.compass-aside',
        '.growth-layout',
        '.editorial-card',
        '.birthday-card'
    ].join(', ');

    // Bloques hoja e hijos editoriales permitidos:
    const REVEAL_SELECTORS = [
        // Encabezados de sección
        '.action-article__header > *',
        '.compass-article__header > *',
        '.leisure-heading > *',
        '.birthday-heading > *',
        '.birthday-tools',
        '.humor-heading > *',
        '.conexion-hero .conexion-container > *',
        // Hijos editoriales
        '.action-copy > *',
        '.action-media-card',
        '.action-summary',
        '.compass-copy > *',
        '.compass-visual',
        '.compass-summary',
        '.editorial-card__content > *',
        '.editorial-figure',
        '.pillar-card',
        // Tarjetas de cuadrícula y módulos (sin .birthday-card)
        '.leisure-card',
        '.events-showcase',
        '.meme-card',
        '.humor-reel',
        '.bloque_vendedor',
        '.contact-card',
        '.disclaimer--repeated'
    ].join(', ');

    const markRevealShown = (el, delayMs) => {
        const clampedDelay = Math.min(Math.max(0, delayMs), 280);
        el.style.setProperty('--reveal-delay', `${clampedDelay}ms`);
        el.setAttribute('data-reveal', 'shown');

        window.setTimeout(() => {
            el.setAttribute('data-reveal-settled', 'true');
        }, clampedDelay + 620);
    };

    if (!isIndexPage && !reducedMotionQuery.matches) {
        const rawTargets = Array.from(document.querySelectorAll(REVEAL_SELECTORS));
        const revealTargets = rawTargets.filter((el) => {
            if (!(el instanceof HTMLElement)) return false;
            if (el.hidden || el.matches(FORBIDDEN_REVEAL_SELECTOR)) return false;
            return true;
        });

        if (revealTargets.length > 0) {
            revealTargets.forEach((el) => {
                el.setAttribute('data-reveal', 'pending');
            });
            root.classList.add('motion-ready');

            const viewportHeight = window.innerHeight || root.clientHeight || 800;
            const aboveFold = [];
            const belowFold = [];

            revealTargets.forEach((el) => {
                const rect = el.getBoundingClientRect();
                if (rect.top < viewportHeight * 0.94 && rect.bottom > 0) {
                    aboveFold.push(el);
                } else {
                    belowFold.push(el);
                }
            });

            // Elementos visibles al cargar entran suavemente de inmediato
            if (aboveFold.length > 0) {
                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => {
                        aboveFold.forEach((el, idx) => {
                            markRevealShown(el, idx * 70);
                        });
                    });
                });
            }

            let revealObserver = null;
            if (belowFold.length > 0 && 'IntersectionObserver' in window) {
                let queuedBatch = [];
                let batchScheduled = false;

                const flushRevealBatch = () => {
                    batchScheduled = false;
                    const items = queuedBatch.slice();
                    queuedBatch = [];

                    items.sort((a, b) => {
                        const ra = a.getBoundingClientRect();
                        const rb = b.getBoundingClientRect();
                        if (Math.abs(ra.top - rb.top) > 24) return ra.top - rb.top;
                        return ra.left - rb.left;
                    });

                    items.forEach((el, idx) => {
                        markRevealShown(el, idx * 70);
                    });
                };

                revealObserver = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (!entry.isIntersecting) return;
                            const target = entry.target;
                            revealObserver.unobserve(target);
                            if (target.getAttribute('data-reveal') === 'shown') return;

                            queuedBatch.push(target);
                            if (!batchScheduled) {
                                batchScheduled = true;
                                window.requestAnimationFrame(flushRevealBatch);
                            }
                        });
                    },
                    {
                        threshold: 0.08,
                        rootMargin: '0px 0px -40px 0px'
                    }
                );

                belowFold.forEach((el) => revealObserver.observe(el));
            } else if (belowFold.length > 0) {
                belowFold.forEach((el, idx) => markRevealShown(el, idx * 70));
            }

            // Respaldo de seguridad progresiva (1800ms): garantiza que ningún bloque quede oculto
            const revealAllRemaining = (instant = false) => {
                if (revealObserver) {
                    revealObserver.disconnect();
                    revealObserver = null;
                }
                const remaining = document.querySelectorAll('[data-reveal]:not([data-reveal="shown"])');
                remaining.forEach((el, idx) => {
                    if (el instanceof HTMLElement) {
                        markRevealShown(el, instant ? 0 : idx * 70);
                    }
                });
            };

            window.setTimeout(() => revealAllRemaining(false), 1800);

            reducedMotionQuery.addEventListener('change', (e) => {
                if (e.matches) revealAllRemaining(true);
            });
        }
    }

    // ---------- 4. SPOTLIGHT INTERACTIVO SUTIL EN TARJETAS ----------
    const SPOTLIGHT_SELECTOR = '.leisure-card, .pillar-card, .bloque_vendedor, .action-media-card, .action-stat';

    if (finePointerQuery.matches && !reducedMotionQuery.matches) {
        const spotlightCards = document.querySelectorAll(SPOTLIGHT_SELECTOR);
        spotlightCards.forEach((card) => {
            if (!(card instanceof HTMLElement)) return;
            if (!card.querySelector(':scope > .motion-spotlight')) {
                const sheen = document.createElement('span');
                sheen.className = 'motion-spotlight';
                sheen.setAttribute('aria-hidden', 'true');
                card.appendChild(sheen);
            }

            let spotFrame = 0;
            let lastClientX = 0;
            let lastClientY = 0;

            card.addEventListener(
                'pointermove',
                (event) => {
                    lastClientX = event.clientX;
                    lastClientY = event.clientY;
                    if (spotFrame) return;

                    spotFrame = window.requestAnimationFrame(() => {
                        spotFrame = 0;
                        const rect = card.getBoundingClientRect();
                        const x = lastClientX - rect.left;
                        const y = lastClientY - rect.top;
                        card.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
                        card.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
                    });
                },
                { passive: true }
            );
        });
    }

    // ---------- 5. CONTADOR AUTOMÁTICO DE CIFRAS DESTACADAS ----------
    // Detecta cifras iniciales o independientes dentro de .action-lead strong,
    // .action-stat strong y .compass-stat strong (ej. "13,826 interacciones" o "8,450 asistentes"),
    // preservando el texto circundante e ignorando fechas o años en títulos.
    const STAT_SELECTOR = '.action-lead strong, .action-stat strong, .compass-stat strong';
    const LEADING_STAT_REGEX = /^(\s*[+$~]?\s*)(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(%?)(\s+[\s\S]*|\s*)$/;
    const SPANISH_DATE_TAIL_REGEX = /^\s*(?:de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|\d{4})\b|al\s+\d+\b)/i;

    const parseStatElement = (el) => {
        if (el.children.length > 0) return null;
        const text = el.textContent || '';
        const match = text.match(LEADING_STAT_REGEX);
        if (!match) return null;

        const [, prefix, rawNumber, percentSign, suffix] = match;
        if (SPANISH_DATE_TAIL_REGEX.test(suffix)) return null;

        const cleanNumeric = rawNumber.replace(/,/g, '');
        const targetValue = Number(cleanNumeric);
        if (!Number.isFinite(targetValue) || targetValue <= 0) return null;

        const hasComma = rawNumber.includes(',');
        const trimmedSuffix = suffix.trim();
        // Evitar animar un año suelto como "2026"
        if (!hasComma && !percentSign && !trimmedSuffix && targetValue >= 1900 && targetValue <= 2100) {
            return null;
        }

        const decimalPart = cleanNumeric.split('.')[1];
        const decimals = decimalPart ? decimalPart.length : 0;

        return {
            prefix,
            rawNumber,
            targetValue,
            decimals,
            suffix: `${percentSign}${suffix}`
        };
    };

    if (!reducedMotionQuery.matches) {
        const statCandidates = Array.from(document.querySelectorAll(STAT_SELECTOR));
        const parsedStats = [];

        statCandidates.forEach((el) => {
            if (!(el instanceof HTMLElement)) return;
            const parsed = parseStatElement(el);
            if (!parsed) return;

            el.textContent = '';
            if (parsed.prefix) {
                el.appendChild(document.createTextNode(parsed.prefix));
            }
            const counterSpan = document.createElement('span');
            counterSpan.className = 'motion-counter';
            counterSpan.textContent = parsed.rawNumber;
            el.appendChild(counterSpan);

            if (parsed.suffix) {
                el.appendChild(document.createTextNode(parsed.suffix));
            }

            parsedStats.push({ el, counterSpan, ...parsed, animated: false });
        });

        const animateStat = (item) => {
            if (item.animated) return;
            item.animated = true;

            if (reducedMotionQuery.matches) {
                item.counterSpan.textContent = item.rawNumber;
                return;
            }

            const formatter = new Intl.NumberFormat('es-MX', {
                minimumFractionDigits: item.decimals,
                maximumFractionDigits: item.decimals
            });

            const durationMs = 1200;
            const startTime = performance.now();
            item.counterSpan.textContent = formatter.format(0);

            const step = (now) => {
                if (reducedMotionQuery.matches) {
                    item.counterSpan.textContent = item.rawNumber;
                    return;
                }

                const elapsed = now - startTime;
                const progress = Math.min(1, Math.max(0, elapsed / durationMs));
                const eased = 1 - Math.pow(1 - progress, 3); // Ease-out cubic

                if (progress < 1) {
                    const current = item.decimals > 0
                        ? Number((item.targetValue * eased).toFixed(item.decimals))
                        : Math.round(item.targetValue * eased);
                    item.counterSpan.textContent = formatter.format(current);
                    window.requestAnimationFrame(step);
                } else {
                    item.counterSpan.textContent = formatter.format(item.targetValue);
                }
            };

            window.requestAnimationFrame(step);
        };

        if (parsedStats.length > 0) {
            if ('IntersectionObserver' in window) {
                const statObserver = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (!entry.isIntersecting) return;
                            statObserver.unobserve(entry.target);
                            const found = parsedStats.find((s) => s.el === entry.target);
                            if (found) animateStat(found);
                        });
                    },
                    { threshold: 0.2 }
                );

                parsedStats.forEach((item) => statObserver.observe(item.el));
            } else {
                parsedStats.forEach(animateStat);
            }
        }
    }
})();
