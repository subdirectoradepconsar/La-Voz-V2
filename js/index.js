// ============================================================================
// index.js - Interacciones exclusivas de la portada (index.html)
// ============================================================================
// GUÍA RÁPIDA DE MANTENIMIENTO MENSUAL (PARA ENERO 2027 Y PRÓXIMAS EDICIONES):
// 1. MODO ESTACIONAL AUTOMÁTICO (Nieve vs. Luz Editorial):
//    - Este script lee automáticamente el texto de #edition-title (ej. "Diciembre").
//    - Si el mes es "Diciembre" o "Enero", activa el MODO INVIERNO: destellos de
//      cristal de 6 puntas y bokeh luminoso en turquesa CONSAR y dorado cálido.
//    - De "Febrero" a "Noviembre", cambia solito a MODO EDITORIAL: motas de luz
//      suaves flotando en tonos turquesa (--index-teal) y luz cálida, sin nieve.
//    - ¡No necesitas editar este archivo cada mes! Solo cambia el mes en index.html.
//    - (Opcional) Si algún mes quieres forzar un modo manualmente en index.html,
//      puedes agregar data-season="winter", data-season="editorial" o
//      data-season="off" en la etiqueta <body>.
//
// 2. VENTANITA DE CUMPLEAÑOS (MODAL):
//    - Abre con #birthday-open, cierra con #birthday-close, clic afuera o Escape.
//    - Usa la clase .is-open en #birthday-modal (definida en css/index.css) y
//      dispara una explosión festiva de confeti en canvas durante ~3 segundos.
//
// 3. ACCESIBILIDAD:
//    - Respeta automáticamente `prefers-reduced-motion: reduce` desactivando
//      parallax, partículas continuas, imán del botón y confeti en movimiento.
// ============================================================================

(() => {
    const heroShowcase = document.querySelector('.hero-showcase');
    const editionTitle = document.getElementById('edition-title');
    const birthdayOpen = document.getElementById('birthday-open');
    const birthdayModal = document.getElementById('birthday-modal');
    const birthdayClose = document.getElementById('birthday-close');

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    let isModalOpen = false;

    // ------------------------------------------------------------------------
    // 1. DETECCIÓN INTELIGENTE DE TEMPORADA (Diciembre/Enero vs. Feb–Nov)
    // ------------------------------------------------------------------------
    const normalizeText = (value) =>
        (value || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

    const detectCoverSeason = () => {
        const manualSeason = normalizeText(document.body.dataset.season);
        if (manualSeason === 'off' || manualSeason === 'none') return 'off';
        if (manualSeason === 'winter' || manualSeason === 'invierno') return 'winter';
        if (manualSeason === 'editorial' || manualSeason === 'default') return 'editorial';

        const monthText = normalizeText(editionTitle ? editionTitle.textContent : '');
        if (monthText.includes('diciembre') || monthText.includes('enero')) {
            return 'winter';
        }
        return 'editorial';
    };

    const currentSeason = detectCoverSeason();
    if (heroShowcase) {
        heroShowcase.dataset.season = currentSeason;
    }

    // ------------------------------------------------------------------------
    // 2. PARALLAX 3D MULTICAPA EN .hero-showcase (Solo mouse fino en escritorio)
    // ------------------------------------------------------------------------
    // Estado compartido de puntero para el parallax y la reacción de partículas
    const pointerState = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        targetPx: 0,
        targetPy: 0,
        currentPx: 0,
        currentPy: 0,
        rafId: 0
    };

    const canUseParallax = () =>
        Boolean(heroShowcase) &&
        finePointerQuery.matches &&
        !reducedMotionQuery.matches &&
        window.innerWidth > 820;

    const stepParallax = () => {
        if (!heroShowcase) {
            pointerState.rafId = 0;
            return;
        }

        const damping = 0.08;
        pointerState.currentPx += (pointerState.targetPx - pointerState.currentPx) * damping;
        pointerState.currentPy += (pointerState.targetPy - pointerState.currentPy) * damping;

        const doneX = Math.abs(pointerState.targetPx - pointerState.currentPx) < 0.0012;
        const doneY = Math.abs(pointerState.targetPy - pointerState.currentPy) < 0.0012;

        if (doneX && doneY) {
            pointerState.currentPx = pointerState.targetPx;
            pointerState.currentPy = pointerState.targetPy;
        }

        heroShowcase.style.setProperty('--px', pointerState.currentPx.toFixed(4));
        heroShowcase.style.setProperty('--py', pointerState.currentPy.toFixed(4));

        if (doneX && doneY) {
            pointerState.rafId = 0;
        } else {
            pointerState.rafId = window.requestAnimationFrame(stepParallax);
        }
    };

    const startParallaxLoop = () => {
        if (!pointerState.rafId && heroShowcase && !reducedMotionQuery.matches) {
            pointerState.rafId = window.requestAnimationFrame(stepParallax);
        }
    };

    const resetParallaxImmediate = () => {
        if (pointerState.rafId) {
            window.cancelAnimationFrame(pointerState.rafId);
            pointerState.rafId = 0;
        }
        pointerState.active = false;
        pointerState.targetPx = 0;
        pointerState.targetPy = 0;
        pointerState.currentPx = 0;
        pointerState.currentPy = 0;
        if (heroShowcase) {
            heroShowcase.style.setProperty('--px', '0');
            heroShowcase.style.setProperty('--py', '0');
        }
    };

    if (heroShowcase) {
        heroShowcase.addEventListener('pointermove', (event) => {
            if (reducedMotionQuery.matches) return;

            const rect = heroShowcase.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const localX = event.clientX - rect.left;
            const localY = event.clientY - rect.top;

            if (pointerState.active) {
                pointerState.vx = Math.max(-24, Math.min(24, localX - pointerState.x));
                pointerState.vy = Math.max(-24, Math.min(24, localY - pointerState.y));
            }
            pointerState.x = localX;
            pointerState.y = localY;
            pointerState.active = true;

            if (canUseParallax()) {
                const nx = ((localX / rect.width) - 0.5) * 2;
                const ny = ((localY / rect.height) - 0.5) * 2;
                pointerState.targetPx = Math.max(-1, Math.min(1, nx));
                pointerState.targetPy = Math.max(-1, Math.min(1, ny));
                startParallaxLoop();
            }
        }, { passive: true });

        heroShowcase.addEventListener('pointerleave', () => {
            pointerState.active = false;
            pointerState.targetPx = 0;
            pointerState.targetPy = 0;
            if (canUseParallax()) {
                startParallaxLoop();
            } else {
                resetParallaxImmediate();
            }
        }, { passive: true });
    }

    // ------------------------------------------------------------------------
    // 3. LIENZO AMBIENTAL ESTACIONAL (.hero-particles) DENTRO DE .hero-showcase
    // ------------------------------------------------------------------------
    let syncHeroParticlesState = () => {};

    if (heroShowcase && currentSeason !== 'off') {
        const canvas = document.createElement('canvas');
        canvas.className = 'hero-particles';
        canvas.setAttribute('aria-hidden', 'true');
        heroShowcase.prepend(canvas);

        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let dpr = 1;
        let particles = [];
        let animationFrameId = 0;
        let lastTimestamp = 0;

        // Pre-renderizamos sellos suaves de bokeh (32x32) para máximo rendimiento
        const createBokehStamp = (rgbString) => {
            const stamp = document.createElement('canvas');
            stamp.width = 32;
            stamp.height = 32;
            const sctx = stamp.getContext('2d');
            if (!sctx) return stamp;
            const grad = sctx.createRadialGradient(16, 16, 1, 16, 16, 15);
            grad.addColorStop(0, `rgba(${rgbString}, 1)`);
            grad.addColorStop(0.42, `rgba(${rgbString}, 0.48)`);
            grad.addColorStop(1, `rgba(${rgbString}, 0)`);
            sctx.fillStyle = grad;
            sctx.fillRect(0, 0, 32, 32);
            return stamp;
        };

        const bokehStamps = {
            teal: createBokehStamp('18, 167, 149'),
            tealDeep: createBokehStamp('15, 159, 143'),
            gold: createBokehStamp('246, 196, 83'),
            ice: createBokehStamp('56, 189, 248')
        };

        const isWinter = currentSeason === 'winter';

        const createParticle = (initialRandomY = true) => {
            const roll = Math.random();
            // En invierno (dic/ene): mezcla de bokeh luminoso y cristales de 6 puntas.
            // El resto del año (feb-nov): bokeh editorial turquesa y luz cálida.
            const kind = isWinter && roll < 0.4 ? 'crystal' : 'bokeh';

            let paletteKey = 'teal';
            let strokeRgb = '18, 167, 149';

            if (isWinter) {
                const colorRoll = Math.random();
                if (colorRoll < 0.44) {
                    paletteKey = 'teal';
                    strokeRgb = '15, 159, 143';
                } else if (colorRoll < 0.78) {
                    paletteKey = 'gold';
                    strokeRgb = '234, 179, 56';
                } else {
                    paletteKey = 'ice';
                    strokeRgb = '14, 165, 233';
                }
            } else {
                const colorRoll = Math.random();
                if (colorRoll < 0.58) {
                    paletteKey = 'teal';
                } else if (colorRoll < 0.84) {
                    paletteKey = 'tealDeep';
                } else {
                    paletteKey = 'gold';
                }
            }

            const size = kind === 'crystal'
                ? 2.8 + Math.random() * 3.4
                : 3.2 + Math.random() * 6.8;

            const baseAlpha = kind === 'crystal'
                ? 0.22 + Math.random() * 0.26
                : 0.14 + Math.random() * 0.24;

            // En invierno caen suavemente; en modo editorial flotan hacia arriba con brisa
            const vy = isWinter
                ? (0.18 + Math.random() * 0.36)
                : -(0.12 + Math.random() * 0.26);

            const vx = (Math.random() - 0.5) * 0.26;

            return {
                x: Math.random() * Math.max(width, 1),
                y: initialRandomY
                    ? Math.random() * Math.max(height, 1)
                    : (isWinter ? -12 : height + 12),
                size,
                baseAlpha,
                vx,
                vy,
                ivx: 0,
                ivy: 0,
                swayAmp: 0.14 + Math.random() * 0.32,
                swayFreq: 0.0007 + Math.random() * 0.0011,
                phase: Math.random() * Math.PI * 2,
                twinkleFreq: 0.0014 + Math.random() * 0.002,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.014,
                kind,
                stamp: bokehStamps[paletteKey],
                strokeRgb
            };
        };

        const desiredParticleCount = () => (window.innerWidth < 768 ? 22 : 36);

        const resizeCanvas = () => {
            if (!ctx) return;
            const rect = heroShowcase.getBoundingClientRect();
            width = Math.max(1, Math.round(rect.width));
            height = Math.max(1, Math.round(rect.height));
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const targetCount = desiredParticleCount();
            if (particles.length === 0) {
                particles = Array.from({ length: targetCount }, () => createParticle(true));
            } else if (particles.length > targetCount) {
                particles.length = targetCount;
            } else {
                while (particles.length < targetCount) {
                    particles.push(createParticle(true));
                }
            }
        };

        // Dibuja un delicado cristal invernal de 6 puntas
        const drawCrystal6 = (p, alpha) => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.strokeStyle = `rgba(${p.strokeRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.05;
            ctx.lineCap = 'round';

            const r = p.size;
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                const angle = (i * Math.PI) / 3;
                const cx = Math.cos(angle) * r;
                const cy = Math.sin(angle) * r;
                ctx.moveTo(-cx, -cy);
                ctx.lineTo(cx, cy);
            }
            ctx.stroke();

            // Pequeño núcleo luminoso en el centro del cristal
            ctx.fillStyle = `rgba(${p.strokeRgb}, ${Math.min(1, alpha * 1.35).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.9, r * 0.22), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        const renderParticles = (now) => {
            if (!ctx) return;
            const dt = lastTimestamp ? Math.min((now - lastTimestamp) / 16.667, 2.2) : 1;
            lastTimestamp = now;

            ctx.clearRect(0, 0, width, height);

            // Decaimiento suave de la velocidad del cursor
            pointerState.vx *= 0.9;
            pointerState.vy *= 0.9;

            const centerX = width * 0.5;
            const centerY = height * 0.5;
            const safeZoneRx = Math.max(140, width * 0.22);
            const safeZoneRy = Math.max(110, height * 0.28);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                // Reacción sutil a la velocidad del puntero cercano
                if (pointerState.active && (Math.abs(pointerState.vx) > 0.05 || Math.abs(pointerState.vy) > 0.05)) {
                    const dx = p.x - pointerState.x;
                    const dy = p.y - pointerState.y;
                    const distSq = dx * dx + dy * dy;
                    const radius = 150;
                    if (distSq < radius * radius) {
                        const falloff = 1 - Math.sqrt(distSq) / radius;
                        p.ivx += pointerState.vx * falloff * 0.024;
                        p.ivy += pointerState.vy * falloff * 0.024;
                    }
                }

                p.ivx *= 0.95;
                p.ivy *= 0.95;

                const windSway = Math.sin(now * p.swayFreq + p.phase) * p.swayAmp;
                p.x += (p.vx + windSway + p.ivx) * dt;
                p.y += (p.vy + p.ivy) * dt;
                p.rotation += p.rotationSpeed * dt;

                // Reciclaje continuo al salir de los bordes
                const margin = 16;
                if (p.x < -margin) p.x = width + margin;
                else if (p.x > width + margin) p.x = -margin;

                if (isWinter && p.y > height + margin) {
                    p.y = -margin;
                    p.x = Math.random() * width;
                } else if (!isWinter && p.y < -margin) {
                    p.y = height + margin;
                    p.x = Math.random() * width;
                } else if (p.y < -margin * 2) {
                    p.y = height + margin;
                } else if (p.y > height + margin * 2) {
                    p.y = -margin;
                }

                // Atenuación suave detrás del texto central para legibilidad impecable
                const ndx = (p.x - centerX) / safeZoneRx;
                const ndy = (p.y - centerY) / safeZoneRy;
                const centerDist = ndx * ndx + ndy * ndy;
                const readabilityFactor = centerDist < 1 ? 0.38 + 0.62 * centerDist : 1;

                const twinkle = 0.72 + 0.28 * Math.sin(now * p.twinkleFreq + p.phase);
                const alpha = p.baseAlpha * twinkle * readabilityFactor;

                if (p.kind === 'crystal') {
                    drawCrystal6(p, alpha);
                } else {
                    const drawDiameter = p.size * 2.6;
                    ctx.globalAlpha = alpha;
                    ctx.drawImage(
                        p.stamp,
                        p.x - drawDiameter * 0.5,
                        p.y - drawDiameter * 0.5,
                        drawDiameter,
                        drawDiameter
                    );
                    ctx.globalAlpha = 1;
                }
            }

            animationFrameId = window.requestAnimationFrame(renderParticles);
        };

        const shouldAnimateParticles = () =>
            !document.hidden &&
            !isModalOpen &&
            !reducedMotionQuery.matches;

        syncHeroParticlesState = () => {
            if (shouldAnimateParticles()) {
                if (!animationFrameId) {
                    lastTimestamp = 0;
                    animationFrameId = window.requestAnimationFrame(renderParticles);
                }
            } else if (animationFrameId) {
                window.cancelAnimationFrame(animationFrameId);
                animationFrameId = 0;
                if (reducedMotionQuery.matches && ctx) {
                    ctx.clearRect(0, 0, width, height);
                }
            }
        };

        resizeCanvas();
        syncHeroParticlesState();

        if ('ResizeObserver' in window) {
            const ro = new ResizeObserver(() => resizeCanvas());
            ro.observe(heroShowcase);
        } else {
            window.addEventListener('resize', resizeCanvas, { passive: true });
        }

        document.addEventListener('visibilitychange', syncHeroParticlesState);
    }

    // ------------------------------------------------------------------------
    // 4. INTERACCIÓN EN ILUSTRACIONES (Rebote elástico + Chispas al hacer clic)
    // ------------------------------------------------------------------------
    if (heroShowcase) {
        const heroVisuals = heroShowcase.querySelectorAll('.hero-visual');
        const sparkleColors = currentSeason === 'winter'
            ? ['#f6c453', '#12a795', '#ef6b75', '#38bdf8']
            : ['#12a795', '#f6c453', '#087d71', '#41cbb9'];

        const spawnClickSparkles = (originX, originY) => {
            const count = 9;
            const baseAngle = Math.random() * Math.PI * 2;

            for (let i = 0; i < count; i++) {
                const sparkle = document.createElement('span');
                const isGlyph = i % 2 === 0;
                sparkle.className = isGlyph ? 'hero-sparkle' : 'hero-sparkle hero-sparkle--dot';
                sparkle.setAttribute('aria-hidden', 'true');
                if (isGlyph) {
                    sparkle.textContent = '✦';
                }

                const angle = baseAngle + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
                const distance = 26 + Math.random() * 34;
                const dx = Math.cos(angle) * distance;
                const dy = Math.sin(angle) * distance - 8;
                const color = sparkleColors[i % sparkleColors.length];
                const sizeRem = isGlyph
                    ? (1.25 + Math.random() * 0.65).toFixed(2) + 'rem'
                    : (0.55 + Math.random() * 0.4).toFixed(2) + 'rem';

                sparkle.style.left = `${originX}px`;
                sparkle.style.top = `${originY}px`;
                sparkle.style.setProperty('--dx', `${dx.toFixed(1)}px`);
                sparkle.style.setProperty('--dy', `${dy.toFixed(1)}px`);
                sparkle.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 220)}deg`);
                sparkle.style.setProperty('--sparkle-scale', (0.75 + Math.random() * 0.45).toFixed(2));
                sparkle.style.setProperty('--sparkle-color', color);
                sparkle.style.setProperty('--sparkle-size', sizeRem);

                const cleanup = () => {
                    if (sparkle.parentNode) sparkle.remove();
                };
                sparkle.addEventListener('animationend', cleanup, { once: true });
                window.setTimeout(cleanup, 850);

                heroShowcase.appendChild(sparkle);
            }
        };

        heroVisuals.forEach((visual) => {
            visual.addEventListener('click', (event) => {
                if (reducedMotionQuery.matches) return;

                // Reinicia el rebote elástico incluso si hacen varios clics seguidos
                visual.classList.remove('is-bouncing');
                void visual.offsetWidth;
                visual.classList.add('is-bouncing');

                const showcaseRect = heroShowcase.getBoundingClientRect();
                const visualRect = visual.getBoundingClientRect();

                const hasPointerCoords = event.clientX !== 0 || event.clientY !== 0;
                const x = hasPointerCoords
                    ? event.clientX - showcaseRect.left
                    : (visualRect.left - showcaseRect.left) + visualRect.width * 0.5;
                const y = hasPointerCoords
                    ? event.clientY - showcaseRect.top
                    : (visualRect.top - showcaseRect.top) + visualRect.height * 0.45;

                spawnClickSparkles(x, y);
            });

            visual.addEventListener('animationend', (event) => {
                if (event.animationName === 'visual-pop') {
                    visual.classList.remove('is-bouncing');
                }
            });
        });
    }

    // ------------------------------------------------------------------------
    // 5. IMÁN SUTIL (±5px) EN EL BOTÓN CTA (#birthday-open)
    // ------------------------------------------------------------------------
    const resetCtaMagnet = () => {
        if (!birthdayOpen) return;
        birthdayOpen.style.setProperty('--mx', '0px');
        birthdayOpen.style.setProperty('--my', '0px');
    };

    if (birthdayOpen) {
        birthdayOpen.addEventListener('pointermove', (event) => {
            if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
            const rect = birthdayOpen.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
            birthdayOpen.style.setProperty('--mx', `${(nx * 5).toFixed(2)}px`);
            birthdayOpen.style.setProperty('--my', `${(ny * 5).toFixed(2)}px`);
        }, { passive: true });

        birthdayOpen.addEventListener('pointerleave', resetCtaMagnet, { passive: true });
        birthdayOpen.addEventListener('blur', resetCtaMagnet);
    }

    // ------------------------------------------------------------------------
    // 6. MODAL DE CUMPLEAÑOS + CONFETI EN CANVAS (Estilo Jonathan Bell)
    // ------------------------------------------------------------------------
    if (birthdayOpen && birthdayModal && birthdayClose) {
        const confettiCanvas = document.createElement('canvas');
        confettiCanvas.className = 'birthday-confetti-canvas';
        confettiCanvas.setAttribute('aria-hidden', 'true');
        birthdayModal.prepend(confettiCanvas);

        const cctx = confettiCanvas.getContext('2d');
        const maxConfettis = 150;
        const possibleColors = [
            'DodgerBlue',
            'OliveDrab',
            'Gold',
            'Pink',
            'SlateBlue',
            'LightBlue',
            'Gold',
            'Violet',
            'PaleGreen',
            'SteelBlue',
            'SandyBrown',
            'Chocolate',
            'Crimson'
        ];
        let confettiPieces = [];
        let confettiRafId = 0;
        let canvasW = window.innerWidth;
        let canvasH = window.innerHeight;

        const randomFromTo = (from, to) => Math.floor(Math.random() * (to - from + 1) + from);

        const resizeConfettiCanvas = () => {
            canvasW = window.innerWidth;
            canvasH = window.innerHeight;
            confettiCanvas.width = canvasW;
            confettiCanvas.height = canvasH;
        };

        const createConfettiParticle = () => ({
            x: Math.random() * canvasW,
            y: Math.random() * canvasH - canvasH,
            r: randomFromTo(11, 33),
            d: Math.random() * maxConfettis + 11,
            color: possibleColors[Math.floor(Math.random() * possibleColors.length)],
            tilt: Math.floor(Math.random() * 33) - 11,
            tiltAngleIncremental: Math.random() * 0.07 + 0.05,
            tiltAngle: 0
        });

        const stopConfettiBurst = () => {
            if (confettiRafId) {
                window.cancelAnimationFrame(confettiRafId);
                confettiRafId = 0;
            }
            confettiPieces = [];
            if (cctx) {
                cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
            }
        };

        const launchConfettiBurst = () => {
            if (!cctx || reducedMotionQuery.matches) return;
            stopConfettiBurst();
            resizeConfettiCanvas();

            confettiPieces = [];
            for (let i = 0; i < maxConfettis; i++) {
                confettiPieces.push(createConfettiParticle());
            }

            const drawConfetti = () => {
                if (!isModalOpen) {
                    stopConfettiBurst();
                    return;
                }

                cctx.clearRect(0, 0, canvasW, canvasH);

                for (let i = 0; i < confettiPieces.length; i++) {
                    const p = confettiPieces[i];
                    cctx.beginPath();
                    cctx.lineWidth = p.r / 2;
                    cctx.strokeStyle = p.color;
                    cctx.moveTo(p.x + p.tilt + p.r / 3, p.y);
                    cctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 5);
                    cctx.stroke();

                    p.tiltAngle += p.tiltAngleIncremental;
                    p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
                    p.tilt = Math.sin(p.tiltAngle - i / 3) * 15;

                    if (p.x > canvasW + 30 || p.x < -30 || p.y > canvasH) {
                        p.x = Math.random() * canvasW;
                        p.y = -30;
                        p.tilt = Math.floor(Math.random() * 10) - 20;
                    }
                }

                confettiRafId = window.requestAnimationFrame(drawConfetti);
            };

            confettiRafId = window.requestAnimationFrame(drawConfetti);
        };

        window.addEventListener('resize', () => {
            if (isModalOpen) resizeConfettiCanvas();
        }, { passive: true });

        const openBirthdayModal = () => {
            isModalOpen = true;
            resetCtaMagnet();
            birthdayModal.classList.add('is-open');
            birthdayModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            syncHeroParticlesState();
            launchConfettiBurst();
            window.setTimeout(() => birthdayClose.focus(), 50);
        };

        const closeBirthdayModal = () => {
            isModalOpen = false;
            stopConfettiBurst();
            birthdayModal.classList.remove('is-open');
            birthdayModal.setAttribute('aria-hidden', 'true');
            document.body.style.removeProperty('overflow');
            syncHeroParticlesState();
            birthdayOpen.focus();
        };

        birthdayOpen.addEventListener('click', openBirthdayModal);
        birthdayClose.addEventListener('click', closeBirthdayModal);
        birthdayModal.addEventListener('click', (event) => {
            if (event.target === birthdayModal) closeBirthdayModal();
        });

        document.addEventListener('keydown', (event) => {
            if (!birthdayModal.classList.contains('is-open')) return;

            if (event.key === 'Escape') {
                closeBirthdayModal();
                return;
            }

            // Mantiene el foco con Tab dentro de la ventanita mientras está abierta
            if (event.key === 'Tab') {
                const focusable = birthdayModal.querySelectorAll(
                    'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
                );
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    // ------------------------------------------------------------------------
    // 7. REACCIÓN EN VIVO A CAMBIOS DE ACCESIBILIDAD / TAMAÑO DE PANTALLA
    // ------------------------------------------------------------------------
    const handleMotionPreferenceChange = () => {
        if (reducedMotionQuery.matches) {
            resetParallaxImmediate();
            resetCtaMagnet();
        }
        syncHeroParticlesState();
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', handleMotionPreferenceChange);
    }

    window.addEventListener('resize', () => {
        if (!canUseParallax()) {
            resetParallaxImmediate();
        }
    }, { passive: true });
})();
