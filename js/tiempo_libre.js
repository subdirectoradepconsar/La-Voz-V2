// ============================================================
// tiempo_libre.js - Solo tiempo_libre.html
// Bloque 1: micro-inclinación 3D suave en tarjetas de recomendación (.leisure-card).
// Bloque 2: carrusel de eventos (.events-carousel), autoplay 7 s (autoplayDelay),
//           pausa al pasar el mouse o enfocar, píldoras con progreso, swipe y flechas.
// Este mes no hay ventana emergente al entrar.
// DISEÑO: estilos en css/a_tiempo_libre.css. Velocidad = autoplayDelay (ms).
// ============================================================

(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ------------------------------------------------------------
    // Bloque 1: Micro-tilt 3D en tarjetas culturales (.leisure-card)
    // ------------------------------------------------------------
    const cards = [...document.querySelectorAll(".leisure-card")];

    if (cards.length > 0) {
        const maxTiltDeg = 3.5;
        const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

        const resetCardTilt = (card) => {
            card.classList.remove("is-tilting");
            card.style.transform = "";
        };

        cards.forEach((card) => {
            let rafId = 0;

            card.addEventListener("pointermove", (event) => {
                if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") {
                    return;
                }

                const rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;

                const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
                const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
                const rotateX = clamp((0.5 - py) * (maxTiltDeg * 2), -maxTiltDeg, maxTiltDeg);
                const rotateY = clamp((px - 0.5) * (maxTiltDeg * 2), -maxTiltDeg, maxTiltDeg);

                if (rafId) window.cancelAnimationFrame(rafId);
                rafId = window.requestAnimationFrame(() => {
                    rafId = 0;
                    if (reducedMotion.matches) return;
                    card.classList.add("is-tilting");
                    card.style.transform = `perspective(900px) translateY(-4px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
                    card.style.setProperty("--aura-x", `${(px * 100).toFixed(1)}%`);
                    card.style.setProperty("--aura-y", `${(py * 100).toFixed(1)}%`);
                });
            });

            const handleLeave = () => {
                if (rafId) {
                    window.cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                resetCardTilt(card);
            };

            card.addEventListener("pointerleave", handleLeave);
            card.addEventListener("pointercancel", handleLeave);
        });

        reducedMotion.addEventListener?.("change", () => {
            if (reducedMotion.matches) {
                cards.forEach(resetCardTilt);
            }
        });
    }

    // ------------------------------------------------------------
    // Bloque 2: Carrusel editorial de eventos (.events-showcase)
    // ------------------------------------------------------------
    const carousel = document.querySelector(".events-carousel");
    const track = document.querySelector(".events-track");
    const slides = [...document.querySelectorAll(".event-slide")];
    const previous = document.querySelector(".events-control--prev");
    const next = document.querySelector(".events-control--next");
    const controls = document.querySelector(".events-showcase__controls");
    const status = document.querySelector(".events-status");

    if (!carousel || !track || slides.length === 0) return;

    const showcase = carousel.closest(".events-showcase") || carousel.parentElement;
    const autoplayDelay = 7000;

    let current = 0;
    let pointerStart = null;
    let autoplayTimer = null;
    let remainingTime = autoplayDelay;
    let timerStartedAt = 0;
    let isHovering = false;
    let isFocused = false;
    let pointerDownInShowcase = false;

    showcase?.style.setProperty("--autoplay-delay", `${autoplayDelay}ms`);
    showcase?.classList.add("is-enhanced");

    // Construcción dinámica de la barra inferior (.events-footer) con píldoras (.events-dot)
    const existingFooter = showcase?.querySelector(".events-footer");
    existingFooter?.remove();

    const footer = document.createElement("div");
    footer.className = "events-footer";

    const dotsGroup = document.createElement("div");
    dotsGroup.className = "events-dots";
    dotsGroup.setAttribute("role", "group");
    dotsGroup.setAttribute("aria-label", "Seleccionar evento");

    const dots = slides.map((slide, slideIndex) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "events-dot";

        const slideTitle = slide.querySelector("h3")?.textContent?.trim();
        dot.setAttribute(
            "aria-label",
            slideTitle
                ? `Ver evento ${slideIndex + 1} de ${slides.length}: ${slideTitle}`
                : `Ver evento ${slideIndex + 1} de ${slides.length}`
        );

        const fill = document.createElement("span");
        fill.className = "events-dot__fill";
        fill.setAttribute("aria-hidden", "true");
        dot.append(fill);

        dot.addEventListener("click", () => {
            navigateTo(slideIndex);
        });

        dot.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
                event.preventDefault();
                const prevIndex = (slideIndex - 1 + slides.length) % slides.length;
                navigateTo(prevIndex);
                dots[prevIndex]?.focus();
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                const nextIndex = (slideIndex + 1) % slides.length;
                navigateTo(nextIndex);
                dots[nextIndex]?.focus();
            }
        });

        dotsGroup.append(dot);
        return dot;
    });

    const counter = document.createElement("p");
    counter.className = "events-footer__counter";
    counter.setAttribute("aria-hidden", "true");

    footer.append(dotsGroup, counter);
    carousel.insertAdjacentElement("afterend", footer);

    const restartActiveDotAnimation = (dot) => {
        const fill = dot?.querySelector(".events-dot__fill");
        if (!fill) return;
        fill.style.animation = "none";
        void fill.offsetWidth;
        fill.style.animation = "";
    };

    const showSlide = (index) => {
        current = (index + slides.length) % slides.length;
        track.style.transform = `translateX(-${current * 100}%)`;

        slides.forEach((slide, slideIndex) => {
            const isActive = slideIndex === current;
            const isHidden = !isActive;
            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", String(isHidden));
            slide.setAttribute("aria-label", `${slideIndex + 1} de ${slides.length}`);
            slide.inert = isHidden;
        });

        dots.forEach((dot, dotIndex) => {
            const isActive = dotIndex === current;
            dot.classList.toggle("is-active", isActive);
            dot.setAttribute("aria-current", isActive ? "true" : "false");
            if (isActive) {
                restartActiveDotAnimation(dot);
            }
        });

        const activeMedia = slides[current].querySelector(".event-slide__media");
        if (controls && activeMedia) activeMedia.append(controls);

        if (status) status.textContent = `Evento ${current + 1} de ${slides.length}`;
        const pad = (num) => String(num).padStart(2, "0");
        counter.innerHTML = `<strong>${pad(current + 1)}</strong><span>/ ${pad(slides.length)}</span>`;
    };

    const isAutoplayBlocked = () =>
        slides.length <= 1 ||
        document.hidden ||
        reducedMotion.matches ||
        isHovering ||
        isFocused;

    const pauseAutoplay = () => {
        if (autoplayTimer !== null) {
            window.clearTimeout(autoplayTimer);
            autoplayTimer = null;
            const elapsed = performance.now() - timerStartedAt;
            remainingTime = Math.max(120, remainingTime - elapsed);
        }
        showcase?.classList.add("is-paused");
    };

    const scheduleAutoplay = (resetFullDelay = false) => {
        window.clearTimeout(autoplayTimer);
        autoplayTimer = null;

        if (resetFullDelay) {
            remainingTime = autoplayDelay;
        }

        if (isAutoplayBlocked()) {
            showcase?.classList.add("is-paused");
            return;
        }

        showcase?.classList.remove("is-paused");
        timerStartedAt = performance.now();
        autoplayTimer = window.setTimeout(() => {
            autoplayTimer = null;
            showSlide(current + 1);
            scheduleAutoplay(true);
        }, remainingTime);
    };

    const navigateTo = (index) => {
        showSlide(index);
        scheduleAutoplay(true);
    };

    const stopControlPointer = (event) => event.stopPropagation();
    previous?.addEventListener("pointerdown", stopControlPointer);
    next?.addEventListener("pointerdown", stopControlPointer);
    previous?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        navigateTo(current - 1);
    });
    next?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        navigateTo(current + 1);
    });

    carousel.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            navigateTo(current - 1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            navigateTo(current + 1);
        }
    });

    carousel.addEventListener("pointerdown", (event) => {
        if (event.target.closest(".events-control")) return;
        pointerStart = event.clientX;
        carousel.setPointerCapture?.(event.pointerId);
    });

    carousel.addEventListener("pointerup", (event) => {
        if (pointerStart === null) return;
        const distance = event.clientX - pointerStart;
        pointerStart = null;
        if (Math.abs(distance) < 45) return;
        navigateTo(current + (distance < 0 ? 1 : -1));
    });

    carousel.addEventListener("pointercancel", () => {
        pointerStart = null;
    });

    // Pausa sincronizada al pasar el cursor o enfocar dentro de .events-showcase
    if (showcase) {
        showcase.addEventListener("pointerenter", (event) => {
            if (event.pointerType === "touch") return;
            isHovering = true;
            pauseAutoplay();
        });

        showcase.addEventListener("pointerleave", (event) => {
            if (event.pointerType === "touch") return;
            isHovering = false;
            scheduleAutoplay(false);
        });

        showcase.addEventListener("pointerdown", () => {
            pointerDownInShowcase = true;
            window.setTimeout(() => {
                pointerDownInShowcase = false;
            }, 0);
        });

        showcase.addEventListener("focusin", () => {
            if (pointerDownInShowcase) return;
            isFocused = true;
            pauseAutoplay();
        });

        showcase.addEventListener("focusout", (event) => {
            if (!showcase.contains(event.relatedTarget)) {
                isFocused = false;
                scheduleAutoplay(false);
            }
        });
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            pauseAutoplay();
        } else {
            scheduleAutoplay(false);
        }
    });

    reducedMotion.addEventListener?.("change", () => {
        if (reducedMotion.matches) {
            pauseAutoplay();
        } else {
            scheduleAutoplay(true);
        }
    });

    showSlide(0);
    scheduleAutoplay(true);
})();
