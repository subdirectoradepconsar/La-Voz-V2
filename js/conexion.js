// ============================================================
// conexion.js - Solo conexion.html (UTF-8)
// Carruseles de imágenes (.carousel-container--multiple): flechas, teclado, swipe,
// puntos interactivos (.conexion-dots), barra visual de progreso (.conexion-autoplay-bar),
// autoplay cada 5 s (AUTOPLAY_DELAY) y pausa limpia en hover, foco, puntero o fuera de vista.
// También ajusta la proporción de imagen (--media-aspect o data-media-aspect en el slide).
// DISEÑO: velocidad = AUTOPLAY_DELAY (ms). Tamaños y colores en css/conexion.css.
//         Para agregar o quitar fotos en un carrusel, solo edita los <figure class="carousel-slide">
//         en conexion.html; los puntos y el contador se generan solos.
// ============================================================

(() => {
    const AUTOPLAY_DELAY = 5000;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mediaContainers = document.querySelectorAll('.carousel-container');
    const carousels = document.querySelectorAll('.carousel-container--multiple');

    const updateMediaAspect = (carousel, slide) => {
        const image = slide?.querySelector('img');
        if (!image) return;

        const applyAspect = () => {
            const customAspect = Number.parseFloat(slide.dataset.mediaAspect);
            const imageAspect = image.naturalWidth / image.naturalHeight;
            const aspect = Number.isFinite(customAspect) && customAspect > 0
                ? customAspect
                : imageAspect;

            if (Number.isFinite(aspect) && aspect > 0) {
                carousel.style.setProperty('--media-aspect', aspect);
            }
        };

        if (image.complete && image.naturalWidth > 0) {
            applyAspect();
        } else {
            image.addEventListener('load', applyAspect, { once: true });
        }
    };

    mediaContainers.forEach((carousel) => {
        updateMediaAspect(carousel, carousel.querySelector('.carousel-slide'));
    });

    carousels.forEach((carousel) => {
        const track = carousel.querySelector('.carousel-track');
        const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
        const previousButton = carousel.querySelector('.carousel-control--prev');
        const nextButton = carousel.querySelector('.carousel-control--next');

        if (!track || slides.length < 2) return;

        carousel.style.setProperty('--autoplay-duration', `${AUTOPLAY_DELAY}ms`);

        // Inyectar puntos de paginación interactivos (.conexion-dots)
        let dotsContainer = carousel.querySelector('.conexion-dots');
        if (!dotsContainer) {
            dotsContainer = document.createElement('div');
            dotsContainer.className = 'conexion-dots';
            dotsContainer.setAttribute('role', 'group');
            dotsContainer.setAttribute('aria-label', 'Seleccionar imagen');
            carousel.appendChild(dotsContainer);
        }

        dotsContainer.textContent = '';
        const dotButtons = slides.map((_, slideIndex) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'conexion-dot';
            dot.setAttribute('aria-label', `Ver imagen ${slideIndex + 1} de ${slides.length}`);
            dotsContainer.appendChild(dot);
            return dot;
        });

        // Inyectar barra visual de autoplay (.conexion-autoplay-bar)
        let progressBar = carousel.querySelector('.conexion-autoplay-bar');
        let progressFill = progressBar?.querySelector('.conexion-autoplay-bar__fill');
        if (!progressBar) {
            progressBar = document.createElement('div');
            progressBar.className = 'conexion-autoplay-bar';
            progressBar.setAttribute('aria-hidden', 'true');

            progressFill = document.createElement('span');
            progressFill.className = 'conexion-autoplay-bar__fill';
            progressBar.appendChild(progressFill);
            carousel.appendChild(progressBar);
        }

        let activeIndex = 0;
        let timerId = null;
        let scrollFrame = null;
        let programmaticScrollTimer = null;
        let isProgrammaticScroll = false;
        let isVisible = !('IntersectionObserver' in window);
        let isKeyboardFocused = false;
        let isPointerDown = false;
        let isHovered = false;
        let remainingMs = AUTOPLAY_DELAY;
        let cycleStartedAt = 0;
        let hasStartedCycle = false;

        const updateStatus = () => {
            carousel.dataset.carouselStatus = `${activeIndex + 1} / ${slides.length}`;
            dotButtons.forEach((dot, idx) => {
                const isActive = idx === activeIndex;
                dot.classList.toggle('is-active', isActive);
                if (isActive) {
                    dot.setAttribute('aria-current', 'true');
                } else {
                    dot.removeAttribute('aria-current');
                }
            });
        };

        const clearAutoplayTimer = () => {
            if (timerId === null) return;
            window.clearTimeout(timerId);
            timerId = null;
        };

        const resetAutoplayCycle = () => {
            clearAutoplayTimer();
            remainingMs = AUTOPLAY_DELAY;
            hasStartedCycle = false;
            carousel.classList.remove('is-autoplay-paused');
            progressFill?.classList.remove('is-running');
        };

        const canAutoplay = () => (
            !reducedMotion.matches &&
            !document.hidden &&
            isVisible &&
            !isKeyboardFocused &&
            !isPointerDown &&
            !isHovered
        );

        const syncAutoplay = () => {
            if (reducedMotion.matches) {
                resetAutoplayCycle();
                return;
            }

            if (canAutoplay()) {
                if (timerId !== null) return;

                carousel.classList.remove('is-autoplay-paused');
                if (!hasStartedCycle) {
                    remainingMs = AUTOPLAY_DELAY;
                    if (progressFill) {
                        progressFill.classList.remove('is-running');
                        void progressFill.offsetWidth;
                        progressFill.classList.add('is-running');
                    }
                    hasStartedCycle = true;
                }

                cycleStartedAt = performance.now();
                timerId = window.setTimeout(() => {
                    timerId = null;
                    resetAutoplayCycle();
                    showSlide(activeIndex + 1);
                }, remainingMs);
                return;
            }

            if (timerId !== null) {
                const elapsed = performance.now() - cycleStartedAt;
                remainingMs = Math.max(120, remainingMs - elapsed);
                clearAutoplayTimer();
            }

            if (hasStartedCycle) {
                carousel.classList.add('is-autoplay-paused');
            }
        };

        const showSlide = (requestedIndex) => {
            activeIndex = (requestedIndex + slides.length) % slides.length;
            updateStatus();
            resetAutoplayCycle();

            if (programmaticScrollTimer !== null) {
                window.clearTimeout(programmaticScrollTimer);
            }
            isProgrammaticScroll = true;
            track.scrollTo({
                left: activeIndex * track.clientWidth,
                behavior: reducedMotion.matches ? 'auto' : 'smooth'
            });

            programmaticScrollTimer = window.setTimeout(() => {
                programmaticScrollTimer = null;
                isProgrammaticScroll = false;
                syncActiveSlide();
            }, reducedMotion.matches ? 0 : 500);
            syncAutoplay();
        };

        const syncActiveSlide = () => {
            if (track.clientWidth === 0) return;
            const nextIndex = Math.max(0, Math.min(
                slides.length - 1,
                Math.round(track.scrollLeft / track.clientWidth)
            ));
            const changed = nextIndex !== activeIndex;
            activeIndex = nextIndex;
            updateStatus();
            if (changed) {
                resetAutoplayCycle();
            }
            syncAutoplay();
        };

        previousButton?.addEventListener('click', () => showSlide(activeIndex - 1));
        nextButton?.addEventListener('click', () => showSlide(activeIndex + 1));

        dotButtons.forEach((dot, dotIndex) => {
            dot.addEventListener('click', () => showSlide(dotIndex));
        });

        track.addEventListener('keydown', (event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            showSlide(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
        });

        track.addEventListener('scroll', () => {
            if (isProgrammaticScroll) return;
            if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
            scrollFrame = window.requestAnimationFrame(() => {
                scrollFrame = null;
                syncActiveSlide();
            });
        }, { passive: true });

        carousel.addEventListener('pointerenter', (event) => {
            if (event.pointerType !== 'mouse') return;
            isHovered = true;
            syncAutoplay();
        });

        carousel.addEventListener('pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            isHovered = false;
            syncAutoplay();
        });

        carousel.addEventListener('focusin', (event) => {
            isKeyboardFocused = event.target.matches(':focus-visible');
            if (isKeyboardFocused) syncAutoplay();
        });

        carousel.addEventListener('focusout', () => {
            window.setTimeout(() => {
                const focusedElement = document.activeElement;
                isKeyboardFocused = Boolean(
                    focusedElement &&
                    carousel.contains(focusedElement) &&
                    focusedElement.matches(':focus-visible')
                );
                syncAutoplay();
            }, 0);
        });

        carousel.addEventListener('pointerdown', () => {
            if (programmaticScrollTimer !== null) {
                window.clearTimeout(programmaticScrollTimer);
                programmaticScrollTimer = null;
            }
            isProgrammaticScroll = false;
            isPointerDown = true;
            syncAutoplay();
        }, { passive: true });

        const releasePointer = () => {
            if (!isPointerDown) return;
            isPointerDown = false;
            syncAutoplay();
        };

        window.addEventListener('pointerup', releasePointer, { passive: true });
        window.addEventListener('pointercancel', releasePointer, { passive: true });

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(([entry]) => {
                isVisible = entry.isIntersecting;
                syncAutoplay();
            }, { threshold: 0.15 });
            observer.observe(carousel);
        }

        document.addEventListener('visibilitychange', syncAutoplay);
        if (typeof reducedMotion.addEventListener === 'function') {
            reducedMotion.addEventListener('change', syncAutoplay);
        } else {
            reducedMotion.addListener(syncAutoplay);
        }
        window.addEventListener('resize', syncActiveSlide, { passive: true });

        updateStatus();
        syncAutoplay();
    });
})();
