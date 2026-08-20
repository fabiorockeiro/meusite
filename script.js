document.addEventListener("DOMContentLoaded", () => {
    // Endereços públicos dos projetos destacados no portfólio.
    const PORTFOLIO_CONFIG = Object.freeze({
        rockeiroBoardUrl: "https://fabiorockeiro.com.br/rockeiroboard/"
    });

    const header = document.querySelector("[data-header]");
    const menuToggle = document.querySelector("[data-menu-toggle]");
    const nav = document.querySelector("[data-nav]");
    const navLinks = [...document.querySelectorAll("[data-nav] a")];
    const progressBar = document.querySelector("[data-progress]");
    const year = document.querySelector("[data-year]");
    const futureLink = document.querySelector("[data-rockeiroboard-link]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (year) year.textContent = new Date().getFullYear();

    const closeMenu = () => {
        nav?.classList.remove("is-open");
        menuToggle?.setAttribute("aria-expanded", "false");
        menuToggle?.setAttribute("aria-label", "Abrir menu");
        document.body.classList.remove("menu-open");
    };

    menuToggle?.addEventListener("click", () => {
        const isOpen = nav?.classList.toggle("is-open") ?? false;
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
        document.body.classList.toggle("menu-open", isOpen);
    });

    navLinks.forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
    });

    const revealItems = document.querySelectorAll(".reveal");
    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
        revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -7%" });
        revealItems.forEach((item) => revealObserver.observe(item));
    }

    const sections = [...document.querySelectorAll("main section[id]")];
    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((link) => {
                    const active = link.hash === `#${entry.target.id}`;
                    if (active) link.setAttribute("aria-current", "page");
                    else link.removeAttribute("aria-current");
                });
            });
        }, { rootMargin: "-32% 0px -58%", threshold: 0 });
        sections.forEach((section) => sectionObserver.observe(section));
    }

    let scrollFrame = 0;
    const updateScrollUI = () => {
        scrollFrame = 0;
        const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
        const scrollProgress = scrollRange > 0 ? window.scrollY / scrollRange : 0;
        if (progressBar) progressBar.style.transform = `scaleX(${scrollProgress})`;
        header?.classList.toggle("is-scrolled", window.scrollY > 18);
    };

    window.addEventListener("scroll", () => {
        if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollUI);
    }, { passive: true });
    updateScrollUI();

    const heroPortrait = document.querySelector("[data-parallax]");
    if (heroPortrait && !reducedMotion.matches && window.matchMedia("(pointer: fine)").matches) {
        heroPortrait.addEventListener("pointermove", (event) => {
            const rect = heroPortrait.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
            const y = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
            heroPortrait.style.setProperty("--parallax-x", `${x}px`);
            heroPortrait.style.setProperty("--parallax-y", `${y}px`);
            const image = heroPortrait.querySelector("img");
            if (image) image.style.transform = `scale(1.025) translate(${x}px, ${y}px)`;
        });
        heroPortrait.addEventListener("pointerleave", () => {
            const image = heroPortrait.querySelector("img");
            if (image) image.style.transform = "";
        });
    }

    document.querySelectorAll("video").forEach((video) => {
        video.addEventListener("play", () => {
            document.querySelectorAll("video").forEach((otherVideo) => {
                if (otherVideo !== video) otherVideo.pause();
            });
        });
    });

    if (futureLink) {
        if (PORTFOLIO_CONFIG.rockeiroBoardUrl) {
            futureLink.href = PORTFOLIO_CONFIG.rockeiroBoardUrl;
            futureLink.target = "_blank";
            futureLink.rel = "noopener noreferrer";
            futureLink.classList.remove("is-disabled");
            futureLink.removeAttribute("aria-disabled");
            futureLink.firstChild.textContent = "Abrir RockeiroBoard ";
        } else {
            futureLink.addEventListener("click", (event) => event.preventDefault());
        }
    }
});
