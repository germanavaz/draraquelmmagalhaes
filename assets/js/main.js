/* =====================================================================
   Dra. Raquel Magalhães — Advogada Empresarial
   JavaScript puro, sem dependências
   ===================================================================== */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------------------------------------------------------
     1) Navegação: fundo ao rolar, esconde ao descer, volta ao subir,
        e marca a seção atual
  --------------------------------------------------------------- */
  const nav = document.querySelector("[data-nav]");
  if (nav) {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      nav.toggleAttribute("data-scrolled", y > 24);

      const goingDown = y > lastY;
      const farEnough = y > window.innerHeight * 0.6;
      const navHasFocus = nav.contains(document.activeElement);
      if (Math.abs(y - lastY) > 6) {
        nav.toggleAttribute("data-hidden", goingDown && farEnough && !navHasFocus);
        lastY = y;
      }
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    nav.addEventListener("focusin", () => nav.removeAttribute("data-hidden"));
    update();

    // Seção atual
    const links = [...nav.querySelectorAll(".nav__links a")];
    const sections = links
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((link) => {
              if (link.getAttribute("href") === `#${entry.target.id}`) {
                link.setAttribute("aria-current", "true");
              } else {
                link.removeAttribute("aria-current");
              }
            });
          });
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      sections.forEach((section) => spy.observe(section));
      // Seções sem link no menu (hero, manifesto, Instagram) limpam a marcação
      document.querySelectorAll("#topo, .manifesto, #instagram").forEach((el) => spy.observe(el));
    }
  }

  /* ---------------------------------------------------------------
     2) Revelação ao rolar — dispara uma única vez por elemento
  --------------------------------------------------------------- */
  const revealables = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const revealer = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    revealables.forEach((el) => revealer.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------------------------------------------------------------
     3) Manifesto: as palavras acendem conforme a leitura avança
  --------------------------------------------------------------- */
  const manifesto = document.querySelector("[data-words]");
  if (manifesto) {
    const words = manifesto.textContent.trim().split(/\s+/);
    manifesto.setAttribute("aria-label", words.join(" "));
    manifesto.innerHTML = words
      .map((word) => `<span class="mw" aria-hidden="true">${word}</span>`)
      .join(" ");

    const spans = [...manifesto.querySelectorAll(".mw")];
    let offsets = [];
    let ticking = false;

    const measure = () => {
      offsets = spans.map((span) => span.offsetTop + span.offsetHeight / 2);
    };

    const paint = () => {
      const top = manifesto.getBoundingClientRect().top;
      const line = window.innerHeight * 0.72;
      spans.forEach((span, i) => span.classList.toggle("is-lit", top + offsets[i] < line));
      ticking = false;
    };

    const request = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    };

    measure();
    paint();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", () => {
      measure();
      request();
    });
    document.fonts?.ready.then(() => {
      measure();
      request();
    });
  }

  /* ---------------------------------------------------------------
     4) Depoimentos: crossfade com troca automática pausável.
        O tempo de cada depoimento acompanha o tamanho do texto.
  --------------------------------------------------------------- */
  const stage = document.querySelector("[data-quotes]");
  if (stage) {
    const section = stage.closest(".quotes");
    const slides = [...stage.querySelectorAll(".quote")];
    const current = section.querySelector("[data-quotes-current]");
    const progress = section.querySelector("[data-quotes-progress]");
    const prev = section.querySelector("[data-quotes-prev]");
    const next = section.querySelector("[data-quotes-next]");
    let index = 0;
    const leaveTimers = new WeakMap();

    const pad = (n) => String(n).padStart(2, "0");

    const durationFor = (slide) => {
      const length = slide.textContent.trim().length;
      return Math.min(Math.max(length * 50, 6000), 14000);
    };

    const startProgress = () => {
      progress.classList.remove("is-running");
      if (reduceMotion.matches) return; // sem troca automática para quem prefere menos movimento
      section.style.setProperty("--quote-duration", `${durationFor(slides[index])}ms`);
      void progress.offsetWidth; // reinicia a animação
      progress.classList.add("is-running");
    };

    const go = (to) => {
      const target = (to + slides.length) % slides.length;
      if (target === index) return;
      const old = slides[index];
      const incoming = slides[target];

      old.classList.remove("is-active");
      old.classList.add("is-leaving");
      old.setAttribute("aria-hidden", "true");
      clearTimeout(leaveTimers.get(old));
      leaveTimers.set(
        old,
        setTimeout(() => old.classList.remove("is-leaving"), 450)
      );

      clearTimeout(leaveTimers.get(incoming));
      incoming.classList.remove("is-leaving");
      incoming.classList.add("is-active");
      incoming.removeAttribute("aria-hidden");

      index = target;
      current.textContent = pad(index + 1);
      startProgress();
    };

    slides.forEach((slide, i) => {
      if (i !== 0) slide.setAttribute("aria-hidden", "true");
    });

    prev.addEventListener("click", () => go(index - 1));
    next.addEventListener("click", () => go(index + 1));
    progress.addEventListener("animationend", () => go(index + 1));

    // Pausa enquanto a pessoa lê (hover/foco) ou quando a seção está fora da tela
    const pause = () => section.setAttribute("data-paused", "");
    const resume = () => section.removeAttribute("data-paused");
    [stage, section.querySelector(".quotes__controls")].forEach((el) => {
      el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && pause());
      el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && resume());
      el.addEventListener("focusin", pause);
      el.addEventListener("focusout", resume);
    });

    if ("IntersectionObserver" in window) {
      let started = false;
      new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            resume();
            if (!started) {
              started = true;
              startProgress();
            }
          } else {
            pause();
          }
        },
        { threshold: 0.35 }
      ).observe(section);
    } else {
      startProgress();
    }

    // Swipe no celular
    let startX = 0;
    let startY = 0;
    stage.addEventListener(
      "touchstart",
      (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      },
      { passive: true }
    );
    stage.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
      },
      { passive: true }
    );
  }

  /* ---------------------------------------------------------------
     4b) Posts do Instagram
         Mobile: carrossel contínuo em loop — corre sozinho, aceita arrastar
         (com inércia), dá um respiro após o toque e ganha impulso com o scroll.
         Desktop: grade de 4 colunas em que cada coluna desliza numa velocidade
         diferente conforme a página rola (parallax suavizado).
         Tudo via transform, para ficar liso em subpixel.
  --------------------------------------------------------------- */
  const viewport = document.querySelector("[data-posts]");
  const track = viewport?.querySelector(".posts");
  if (viewport && track && !reduceMotion.matches) {
    const desktop = window.matchMedia("(min-width: 900px)");
    const originals = [...track.children];
    const links = originals.map((item) => item.querySelector("a"));

    let mode = null; // "loop" | "parallax"
    let visible = false;
    let last = performance.now();

    /* ---- Carrossel (mobile) ---- */
    let loopWidth = 0;
    let position = 0;
    let boost = 0;
    let inertia = 0;
    let holdUntil = 0;
    let focused = false;
    let drag = null;
    let dragged = false;

    const measure = () => {
      if (mode !== "loop") return;
      loopWidth = track.children[originals.length].offsetLeft - track.children[0].offsetLeft;
    };
    const render = () => {
      if (loopWidth) position = ((position % loopWidth) + loopWidth) % loopWidth;
      track.style.transform = `translate3d(${-position}px, 0, 0)`;
    };

    const startLoop = () => {
      originals.forEach((item) => {
        const clone = item.cloneNode(true);
        clone.removeAttribute("data-reveal");
        clone.classList.add("is-in");
        clone.setAttribute("aria-hidden", "true");
        clone.setAttribute("data-clone", "");
        clone.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
        track.appendChild(clone);
      });
      viewport.setAttribute("data-loop", "");
      mode = "loop";
      position = 0;
      measure();
    };
    const stopLoop = () => {
      track.querySelectorAll("[data-clone]").forEach((clone) => clone.remove());
      viewport.removeAttribute("data-loop");
      viewport.removeAttribute("data-dragging");
      track.style.transform = "";
      drag = null;
      inertia = 0;
    };

    /* ---- Parallax (desktop) ---- */
    const FACTORS = [-0.45, 0.75, -0.25, 1]; // velocidade relativa de cada coluna
    const AMPLITUDE = 90; // deslocamento máximo, em px
    let current = FACTORS.map(() => 0);

    const startParallax = () => {
      track.setAttribute("data-parallax", "");
      mode = "parallax";
      current = FACTORS.map(() => 0);
    };
    const stopParallax = () => {
      track.removeAttribute("data-parallax");
      links.forEach((a) => (a.style.transform = ""));
    };

    const applyMode = () => {
      if (mode === "loop") stopLoop();
      if (mode === "parallax") stopParallax();
      if (desktop.matches) startParallax();
      else startLoop();
    };
    applyMode();
    desktop.addEventListener("change", applyMode);
    window.addEventListener("resize", measure);

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (visible && mode === "loop" && !drag) {
        if (Math.abs(inertia) > 4) {
          position += inertia * dt;
          inertia *= Math.pow(0.02, dt); // desacelera de forma natural
          render();
        } else if (!focused && now > holdUntil) {
          position += (36 + boost) * dt;
          render();
        }
      }

      if (visible && mode === "parallax") {
        // -1 quando a grade entra por baixo, +1 quando sai por cima
        const rect = track.getBoundingClientRect();
        const progress = Math.max(
          -1,
          Math.min(1, (window.innerHeight / 2 - (rect.top + rect.height / 2)) / window.innerHeight)
        );
        const ease = 1 - Math.pow(0.0005, dt); // suavização independente do frame rate
        links.forEach((a, i) => {
          const col = i % 4;
          const target = -progress * AMPLITUDE * FACTORS[col];
          current[col] += (target - current[col]) * (i < 4 ? ease : 0);
          a.style.transform = `translate3d(0, ${current[col].toFixed(2)}px, 0)`;
        });
      }

      boost *= Math.pow(0.02, dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    // Rolar a página dá impulso ao carrossel, que se dissipa sozinho
    let lastPageY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        const dy = Math.abs(window.scrollY - lastPageY);
        lastPageY = window.scrollY;
        if (visible && mode === "loop") boost = Math.min(boost + dy * 3, 480);
      },
      { passive: true }
    );

    // Arrastar no carrossel. Na vertical, o dedo continua rolando a página.
    viewport.addEventListener("pointerdown", (e) => {
      if (mode !== "loop" || (e.pointerType === "mouse" && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position, lastX: e.clientX, lastT: e.timeStamp, v: 0, active: false };
      dragged = false;
      inertia = 0;
    });
    viewport.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.active = true;
        dragged = true;
        viewport.setPointerCapture(e.pointerId);
        viewport.setAttribute("data-dragging", "");
      }
      const dtMs = Math.max(e.timeStamp - drag.lastT, 1);
      drag.v = 0.8 * ((drag.lastX - e.clientX) / dtMs) * 1000 + 0.2 * drag.v;
      drag.lastX = e.clientX;
      drag.lastT = e.timeStamp;
      position = drag.start - dx;
      render();
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.active) inertia = Math.max(Math.min(drag.v, 2000), -2000);
      holdUntil = performance.now() + 1800;
      drag = null;
      viewport.removeAttribute("data-dragging");
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);

    // Se arrastou, o toque não abre o post
    viewport.addEventListener(
      "click",
      (e) => {
        if (dragged) {
          e.preventDefault();
          dragged = false;
        }
      },
      true
    );
    viewport.addEventListener("dragstart", (e) => {
      if (mode === "loop") e.preventDefault();
    });

    // Teclado: ao focar um post no carrossel, para e traz o post para a vista
    viewport.addEventListener("focusin", (e) => {
      if (mode !== "loop") return;
      focused = true;
      const item = e.target.closest(".post");
      viewport.scrollLeft = 0;
      if (item) {
        position = item.offsetLeft - 24;
        render();
      }
    });
    viewport.addEventListener("focusout", () => (focused = false));

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          last = performance.now();
        },
        { rootMargin: "100px 0px" }
      ).observe(viewport);
    } else {
      visible = true;
    }
  }

  /* ---------------------------------------------------------------
     5) Clique numa área de atuação já preenche o assunto do formulário
  --------------------------------------------------------------- */
  const areaSelect = document.getElementById("area");
  document.querySelectorAll("[data-area]").forEach((link) => {
    link.addEventListener("click", () => {
      if (areaSelect) areaSelect.value = link.dataset.area;
    });
  });

  /* ---------------------------------------------------------------
     6) Formulário de contato — envio via Web3Forms
  --------------------------------------------------------------- */
  const form = document.getElementById("contact-form");
  if (form) {
    const feedback = document.getElementById("form-feedback");
    const button = form.querySelector(".btn--submit");
    const ENDPOINT = "https://api.web3forms.com/submit";
    let resetTimer;

    const say = (message, tone = "") => {
      feedback.textContent = message;
      if (tone) feedback.dataset.tone = tone;
      else delete feedback.dataset.tone;
    };

    const setState = (state) => {
      button.dataset.state = state;
      button.disabled = state === "loading";
      button.setAttribute(
        "aria-label",
        { idle: "Enviar mensagem", loading: "Enviando mensagem", success: "Mensagem enviada" }[state]
      );
    };

    const markInvalid = () => {
      let firstInvalid = null;
      form.querySelectorAll("input[required], textarea[required]").forEach((field) => {
        const invalid = !field.checkValidity();
        field.closest(".field")?.toggleAttribute("data-invalid", invalid);
        if (invalid && !firstInvalid) firstInvalid = field;
      });
      return firstInvalid;
    };

    form.addEventListener("input", (e) => {
      const field = e.target.closest(".field");
      if (field?.hasAttribute("data-invalid") && e.target.checkValidity()) {
        field.removeAttribute("data-invalid");
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearTimeout(resetTimer);

      // Honeypot: só robôs preenchem
      if (form.botcheck?.checked) {
        form.reset();
        return;
      }

      const firstInvalid = markInvalid();
      if (firstInvalid) {
        say(
          firstInvalid.type === "email" && firstInvalid.value
            ? "Confira o e-mail informado."
            : "Preencha os campos destacados para enviar.",
          "error"
        );
        firstInvalid.focus();
        return;
      }

      setState("loading");
      say("");

      try {
        const response = await fetch(ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        const result = await response.json();

        if (!result.success) throw new Error(result.message || "Falha no envio");

        setState("success");
        say("Obrigada! Recebi sua mensagem e retorno em breve.", "success");
        form.reset();
        resetTimer = setTimeout(() => setState("idle"), 5000);
      } catch (error) {
        setState("idle");
        say(
          navigator.onLine
            ? "Não foi possível enviar agora. Tente novamente em instantes ou escreva para raquelmagalhaes@yahoo.com.br."
            : "Sem conexão com a internet. Verifique e tente novamente.",
          "error"
        );
      }
    });
  }

  /* ---------------------------------------------------------------
     7) Ano atual no rodapé
  --------------------------------------------------------------- */
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
