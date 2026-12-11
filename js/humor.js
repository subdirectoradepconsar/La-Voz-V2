// ============================================================
// humor.js - Solo humor.html (UTF-8)
// Gestiona automáticamente cualquier cantidad de <article class="meme-card">:
//   - Visor ampliado (#modal-meme) con transición suave, botones Anterior/Siguiente (←/→),
//     contador dinámico ("1 / N"), pie de foto (alt de la imagen), teclado y gesto swipe.
// DISEÑO: para agregar, cambiar o quitar memes el próximo mes, solo edita los bloques
//         <article class="meme-card"> en humor.html; este script arma todo solo.
// ============================================================

const initHumor = () => {
    const memeCards = [...document.querySelectorAll('.meme-card')];
    const modalMeme = document.getElementById('modal-meme');
    const modalDialog = modalMeme?.querySelector('.modal-meme__dialog');
    const modalImg = document.getElementById('modal-img');
    const modalCerrar = document.getElementById('modal-cerrar');

    // ---------- VISOR AMPLIADO MEJORADO (#modal-meme) ----------
    const initMemeLightbox = () => {
        if (!modalMeme || !modalImg || !modalCerrar || memeCards.length === 0) return;

        const memeItems = memeCards
            .map((card) => {
                const trigger = card.querySelector('.contenedor__meme');
                const img = card.querySelector('.meme_img');
                return trigger && img ? { card, trigger, img } : null;
            })
            .filter(Boolean);

        if (memeItems.length === 0) return;

        let activeIndex = 0;
        let lastTrigger = null;
        let touchStartX = 0;
        let touchStartY = 0;

        // Inyectar contador, botones Anterior/Siguiente y pie de foto si no existen
        let counterPill = modalMeme.querySelector('.modal-meme__counter');
        if (!counterPill) {
            counterPill = document.createElement('span');
            counterPill.className = 'modal-meme__counter';
            counterPill.setAttribute('aria-live', 'polite');
            modalMeme.insertBefore(counterPill, modalCerrar);
        }

        let prevButton = modalMeme.querySelector('.modal-meme__nav--prev');
        if (!prevButton) {
            prevButton = document.createElement('button');
            prevButton.type = 'button';
            prevButton.className = 'modal-meme__nav modal-meme__nav--prev';
            prevButton.setAttribute('aria-label', 'Ver meme anterior');
            prevButton.innerHTML = '<span aria-hidden="true">←</span>';
            modalMeme.appendChild(prevButton);
        }

        let nextButton = modalMeme.querySelector('.modal-meme__nav--next');
        if (!nextButton) {
            nextButton = document.createElement('button');
            nextButton.type = 'button';
            nextButton.className = 'modal-meme__nav modal-meme__nav--next';
            nextButton.setAttribute('aria-label', 'Ver meme siguiente');
            nextButton.innerHTML = '<span aria-hidden="true">→</span>';
            modalMeme.appendChild(nextButton);
        }

        let captionEl = modalDialog?.querySelector('.modal-meme__caption');
        if (!captionEl && modalDialog) {
            captionEl = document.createElement('p');
            captionEl.className = 'modal-meme__caption';
            const instagramLink = modalDialog.querySelector('.modal-meme__instagram');
            if (instagramLink) {
                modalDialog.insertBefore(captionEl, instagramLink);
            } else {
                modalDialog.appendChild(captionEl);
            }
        }

        const hasMultiple = memeItems.length > 1;
        prevButton.hidden = !hasMultiple;
        nextButton.hidden = !hasMultiple;
        counterPill.hidden = !hasMultiple;

        const renderSlide = (index, direction = 0) => {
            activeIndex = (index + memeItems.length) % memeItems.length;
            const current = memeItems[activeIndex];
            const src = current.img.currentSrc || current.img.src;
            const alt = (current.img.alt || '').trim();

            modalImg.classList.remove('is-slide-next', 'is-slide-prev');
            modalImg.src = src;
            modalImg.alt = alt || 'Meme ampliado';

            if (captionEl) {
                captionEl.textContent = alt;
            }
            if (counterPill) {
                counterPill.textContent = `${activeIndex + 1} / ${memeItems.length}`;
            }

            if (direction !== 0 && !reducedMotion.matches) {
                void modalImg.offsetWidth;
                modalImg.classList.add(direction > 0 ? 'is-slide-next' : 'is-slide-prev');
            }
        };

        const openModal = (index, triggerEl) => {
            lastTrigger = triggerEl || memeItems[index]?.trigger || null;
            renderSlide(index, 0);
            modalMeme.classList.add('activo');
            modalMeme.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            modalCerrar.focus();
        };

        const closeModal = () => {
            if (!modalMeme.classList.contains('activo')) return;
            modalMeme.classList.remove('activo');
            modalMeme.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';

            const returnTarget = memeItems[activeIndex]?.trigger || lastTrigger;
            returnTarget?.focus();
        };

        const stepSlide = (delta) => {
            if (!modalMeme.classList.contains('activo') || memeItems.length < 2) return;
            renderSlide(activeIndex + delta, delta);
        };

        memeItems.forEach((item, idx) => {
            item.trigger.addEventListener('click', () => openModal(idx, item.trigger));
        });

        modalCerrar.addEventListener('click', (event) => {
            event.stopPropagation();
            closeModal();
        });

        prevButton.addEventListener('click', (event) => {
            event.stopPropagation();
            stepSlide(-1);
        });

        nextButton.addEventListener('click', (event) => {
            event.stopPropagation();
            stepSlide(1);
        });

        modalDialog?.addEventListener('click', (event) => {
            event.stopPropagation();
        });

        modalMeme.addEventListener('click', (event) => {
            if (event.target === modalMeme) {
                closeModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (!modalMeme.classList.contains('activo')) return;

            if (event.key === 'Escape') {
                event.preventDefault();
                closeModal();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                stepSlide(1);
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                stepSlide(-1);
            }
        });

        modalMeme.addEventListener('touchstart', (event) => {
            if (!modalMeme.classList.contains('activo') || event.touches.length !== 1) return;
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
        }, { passive: true });

        modalMeme.addEventListener('touchend', (event) => {
            if (!modalMeme.classList.contains('activo') || event.changedTouches.length !== 1) return;
            const dx = event.changedTouches[0].clientX - touchStartX;
            const dy = event.changedTouches[0].clientY - touchStartY;

            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                stepSlide(dx < 0 ? 1 : -1);
            }
        }, { passive: true });
    };

    initMemeLightbox();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHumor, { once: true });
} else {
    initHumor();
}
