// ============================================================
// logica.js - SCRIPT COMPARTIDO (se carga en TODAS las paginas)
// Contiene:
//   1. Menu de navegacion (hamburguesa animada a "X" y cierre con Escape)
//      -> necesita #hamburger y #nav-menu
//   2. Visor ampliado de memes (respaldo si la pagina NO carga humor.js)
// DISENO: aqui NO se cambian colores ni tamanos; eso vive en css/.
//   Solo se tocan las clases que se agregan/quitan (navegacion--active, is-active, activo).
// ============================================================

// ---------- 1. MENU DE NAVEGACION ----------
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');

if (hamburger && navMenu) {
    // Calcula la distancia real entre las barras para centrar con precisión la "X"
    const syncHamburgerShift = () => {
        const spans = hamburger.querySelectorAll('span');
        if (spans.length !== 3) return;

        const firstRect = spans[0].getBoundingClientRect();
        const lastRect = spans[2].getBoundingClientRect();
        if (firstRect.height > 0 && lastRect.top > firstRect.top) {
            const firstCenter = firstRect.top + firstRect.height / 2;
            const lastCenter = lastRect.top + lastRect.height / 2;
            const shiftPx = (lastCenter - firstCenter) / 2;
            hamburger.style.setProperty('--hamburger-shift', `${shiftPx.toFixed(2)}px`);
        }
    };

    const setNavigationState = (isOpen) => {
        if (isOpen && !hamburger.classList.contains('is-active')) {
            syncHamburgerShift();
        }
        navMenu.classList.toggle('navegacion--active', isOpen);
        hamburger.classList.toggle('is-active', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        hamburger.setAttribute('aria-label', isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    };

    // Función para alternar el menú
    hamburger.addEventListener('click', (e) => {
        e.stopPropagation(); // Evita que el clic llegue al document inmediatamente
        setNavigationState(!navMenu.classList.contains('navegacion--active'));
    });

    // Cerrar al hacer clic en cualquier parte de la pantalla fuera del menú
    document.addEventListener('click', (e) => {
        // Si el menú está activo Y el clic no fue dentro del menú ni en la hamburguesa
        if (navMenu.classList.contains('navegacion--active')) {
            if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) {
                setNavigationState(false);
            }
        }
    });

    // Cerrar el menú con la tecla Escape y regresar el foco al botón hamburguesa
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('navegacion--active')) {
            setNavigationState(false);
            hamburger.focus();
        }
    });

    // Cerrar el menú al hacer clic en un enlace (para anclas o cambio de sección)
    const navLinks = document.querySelectorAll('.navegacion__enlace');
    navLinks.forEach((link) => {
        link.addEventListener('click', () => {
            setNavigationState(false);
        });
    });
}

// ---------- 2. VISOR DE MEMES (modal) ----------
// Visor ampliado para el feed de memes. Si la página incluye js/humor.js,
// ese script especializado toma el control de #modal-meme sin duplicar eventos.
const initSharedMemeViewer = () => {
    if (!document.querySelector('script[src*="humor.js"]')) {
        const modalMeme = document.getElementById('modal-meme');
        const modalImg = document.getElementById('modal-img');
        const modalCerrar = document.getElementById('modal-cerrar');
        const memeCards = document.querySelectorAll('.meme-card');
        let ultimoControlMeme = null;

        if (modalMeme && modalImg && modalCerrar && memeCards.length > 0) {
            const abrirModal = (card, control) => {
                const img = card.querySelector('.meme_img');
                if (!img) return;

                ultimoControlMeme = control;
                modalImg.src = img.currentSrc || img.src;
                modalImg.alt = img.alt || 'Meme ampliado';
                modalMeme.classList.add('activo');
                modalMeme.setAttribute('aria-hidden', 'false');
                modalCerrar.focus();
            };

            const cerrarModal = () => {
                modalMeme.classList.remove('activo');
                modalMeme.setAttribute('aria-hidden', 'true');
                if (ultimoControlMeme) ultimoControlMeme.focus();
            };

            memeCards.forEach((card) => {
                const imageButton = card.querySelector('.contenedor__meme');
                if (imageButton) imageButton.addEventListener('click', () => abrirModal(card, imageButton));
            });

            modalCerrar.addEventListener('click', cerrarModal);
            modalMeme.addEventListener('click', (event) => {
                if (event.target === modalMeme) cerrarModal();
            });

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && modalMeme.classList.contains('activo')) cerrarModal();
            });
        }
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSharedMemeViewer, { once: true });
} else {
    initSharedMemeViewer();
}
