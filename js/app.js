/* ============================================================================
   AUTUMN MEMORIES — SITE INTERACTIONS
   Vanilla JS only. All continuous motion is CSS-driven; JS is used for the
   envelope, typewriter, lightbox, navigation and sound controls.
   ========================================================================== */
(function () {
  "use strict";

  var config = window.AUTUMN || {};
  var doc = document;
  var html = doc.documentElement;
  var reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = reduceMotionQuery.matches;

  function $(selector, root) {
    return (root || doc).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(selector));
  }

  function scrollToElement(target) {
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  /* ==========================================================================
     Header, scroll progress & mobile menu
     ========================================================================== */
  var header = doc.getElementById("siteHeader");
  var scrollProgress = doc.getElementById("scrollProgress");
  var menuBtn = doc.getElementById("menuBtn");
  var mobileMenu = doc.getElementById("mobileMenu");
  var scrollTicking = false;

  function updateScrollUI() {
    var y = window.pageYOffset || html.scrollTop || 0;
    var max = html.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (scrollProgress) scrollProgress.style.transform = "scaleX(" + ratio + ")";
    if (header) header.classList.toggle("is-scrolled", y > 24);
    scrollTicking = false;
  }

  function requestScrollUI() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  function setMenu(open, restoreFocus) {
    if (!menuBtn || !mobileMenu) return;
    mobileMenu.hidden = !open;
    mobileMenu.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) {
      var first = mobileMenu.querySelector("a");
      if (first) first.focus();
    } else if (restoreFocus) {
      menuBtn.focus();
    }
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      setMenu(mobileMenu.hidden);
    });

    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !mobileMenu.hidden) setMenu(false, true);
    });

    doc.addEventListener("click", function (event) {
      if (mobileMenu.hidden) return;
      if (event.target.closest("#mobileMenu") || event.target.closest("#menuBtn")) return;
      setMenu(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && !mobileMenu.hidden) setMenu(false);
    });
  }

  window.addEventListener("scroll", requestScrollUI, { passive: true });
  window.addEventListener("resize", requestScrollUI, { passive: true });
  updateScrollUI();

  /* ==========================================================================
     Falling leaves — generated once, animated entirely in CSS
     ========================================================================== */
  function initLeaves() {
    var field = doc.getElementById("leafField");
    if (!field || reduceMotion) return;

    var palettes = [
      ["#f4bd6f", "#c96a2a"],
      ["#f0cf92", "#b97730"],
      ["#dc8136", "#8f3b1d"],
      ["#f7dda8", "#cf9440"]
    ];
    var fragment = doc.createDocumentFragment();

    for (var i = 0; i < 12; i++) {
      var leaf = doc.createElement("span");
      leaf.className = "leaf";
      var palette = palettes[i % palettes.length];
      var duration = 17 + Math.random() * 15;
      leaf.style.setProperty("--size", (10 + Math.random() * 11).toFixed(1) + "px");
      leaf.style.setProperty("--left", (Math.random() * 100).toFixed(2) + "%");
      leaf.style.setProperty("--dur", duration.toFixed(1) + "s");
      leaf.style.setProperty("--delay", (-Math.random() * duration).toFixed(1) + "s");
      leaf.style.setProperty("--sway", (Math.random() * 18 - 9).toFixed(1) + "vw");
      leaf.style.setProperty("--sway2", (Math.random() * 26 - 13).toFixed(1) + "vw");
      leaf.style.setProperty("--spin", (Math.random() * 640 + 360).toFixed(0) + "deg");
      leaf.style.setProperty("--op", (0.35 + Math.random() * 0.45).toFixed(2));
      leaf.style.setProperty("--c1", palette[0]);
      leaf.style.setProperty("--c2", palette[1]);
      fragment.appendChild(leaf);
    }

    field.appendChild(fragment);
  }

  function initVisibilityPause() {
    function sync() {
      html.classList.toggle("is-hidden", doc.hidden);
      if (!doc.hidden) requestScrollUI();
    }
    doc.addEventListener("visibilitychange", sync);
    sync();
  }

  /* ==========================================================================
     Reveal on scroll
     ========================================================================== */
  function initReveal(extraElements) {
    var elements = $$("[data-reveal]").concat(extraElements || []);
    if (!("IntersectionObserver" in window) || reduceMotion) {
      elements.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.1 });
    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ==========================================================================
     Active chapter in navigation
     ========================================================================== */
  function initChapterObserver() {
    if (!("IntersectionObserver" in window)) return;
    var links = $$(".site-nav a, .mobile-menu a");
    if (!links.length) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          var active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("is-active", active);
          if (active) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    ["welcome", "letter", "music", "gallery", "finale"].forEach(function (id) {
      var section = doc.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  /* ==========================================================================
     Smooth anchor navigation + the "enter" bloom
     ========================================================================== */
  function initAnchorNavigation() {
    var veil = doc.getElementById("enterVeil");

    doc.addEventListener("click", function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link || !link.getAttribute("href") || link.classList.contains("skip-link")) return;
      var hash = link.getAttribute("href");
      var target = doc.querySelector(hash);
      if (!target) return;

      event.preventDefault();
      if (mobileMenu && !mobileMenu.hidden) setMenu(false);
      scrollToElement(target);

      if (window.history && history.replaceState) {
        history.replaceState(null, "", hash);
      }

      if (link.id === "enterBtn" && veil && !reduceMotion) {
        veil.classList.remove("is-active");
        void veil.offsetWidth;
        veil.classList.add("is-active");
      }
    });

    if (veil) {
      veil.addEventListener("animationend", function () {
        veil.classList.remove("is-active");
      });
    }
  }

  /* ==========================================================================
     Love letter — envelope + typewriter
     ========================================================================== */
  var resetLetter = null;

  function initLetter() {
    var letterCfg = config.letter || {};
    var greeting = letterCfg.greeting || "My dearest,";
    var paragraphs = Array.isArray(letterCfg.paragraphs) ? letterCfg.paragraphs.slice() : [];
    var signature = letterCfg.signature || "";
    var ps = letterCfg.ps || "";

    var stage = $(".letter-stage");
    var panel = doc.getElementById("letterPanel");
    var envelope = doc.getElementById("envelopeBtn");
    var heading = doc.getElementById("letterHeading");
    var paragraphsWrap = $(".letter-paragraphs");
    var signatureEl = $(".letter-signature");
    var psEl = $(".letter-ps");
    var skipBtn = doc.getElementById("skipTyping");
    var replayBtn = doc.getElementById("replayTyping");
    var srText = doc.getElementById("letterScreenReaderText");
    if (!stage || !panel || !envelope || !heading || !paragraphsWrap) return;

    heading.textContent = greeting;

    var segments = [];
    paragraphs.forEach(function (text) {
      var el = doc.createElement("p");
      el.className = "letter-para is-pending";
      var node = doc.createTextNode("");
      el.appendChild(node);
      paragraphsWrap.appendChild(el);
      segments.push({ el: el, node: node, text: text, pause: 460 });
    });

    [
      { el: signatureEl, text: signature, pause: 300 },
      { el: psEl, text: ps, pause: 0 }
    ].forEach(function (item) {
      if (!item.el) return;
      item.el.classList.add("is-pending");
      var node = doc.createTextNode("");
      item.el.appendChild(node);
      segments.push({ el: item.el, node: node, text: item.text, pause: item.pause });
    });

    if (srText) {
      srText.textContent = [greeting].concat(paragraphs, [signature, ps]).filter(Boolean).join("\n\n");
    }

    var cursor = doc.createElement("span");
    cursor.className = "typing-cursor";
    cursor.setAttribute("aria-hidden", "true");

    var opened = false;
    var typing = false;
    var typeTimer = null;
    var startTimer = null;
    var segIndex = 0;
    var charIndex = 0;

    function announceSkipButton(show) {
      if (skipBtn) skipBtn.hidden = !show;
    }

    function completeTyping() {
      typing = false;
      segIndex = 0;
      charIndex = 0;
      if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
      panel.classList.add("is-complete");
      announceSkipButton(false);
      if (replayBtn) replayBtn.hidden = false;
    }

    function fillInstantly() {
      typing = false;
      window.clearTimeout(typeTimer);
      window.clearTimeout(startTimer);
      if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
      segments.forEach(function (segment) {
        segment.node.nodeValue = segment.text;
        segment.el.classList.remove("is-typing", "is-pending");
      });
      completeTyping();
    }

    function typeStep() {
      if (!typing) return;
      if (doc.hidden) {
        typeTimer = window.setTimeout(typeStep, 500);
        return;
      }
      if (segIndex >= segments.length) {
        completeTyping();
        return;
      }

      var segment = segments[segIndex];
      if (!segment.text) {
        segIndex += 1;
        charIndex = 0;
        typeTimer = window.setTimeout(typeStep, 120);
        return;
      }

      if (charIndex === 0) {
        segment.el.classList.remove("is-pending");
        segment.el.appendChild(cursor);
        segment.el.classList.add("is-typing");
      }

      charIndex += 1;
      segment.node.nodeValue = segment.text.slice(0, charIndex);

      if (charIndex >= segment.text.length) {
        segment.el.classList.remove("is-typing");
        segIndex += 1;
        charIndex = 0;
        typeTimer = window.setTimeout(typeStep, segment.pause || 260);
      } else {
        var ch = segment.text.charAt(charIndex - 1);
        var delay = 20;
        if (".!?".indexOf(ch) !== -1) delay += 170;
        else if (",;\u2014".indexOf(ch) !== -1) delay += 80;
        typeTimer = window.setTimeout(typeStep, delay);
      }
    }

    function startTyping() {
      if (typing || !opened) return;
      if (reduceMotion) {
        fillInstantly();
        return;
      }
      typing = true;
      segIndex = 0;
      charIndex = 0;
      panel.classList.remove("is-complete");
      if (replayBtn) replayBtn.hidden = true;
      announceSkipButton(true);
      typeStep();
    }

    function resetTypedContent() {
      window.clearTimeout(typeTimer);
      window.clearTimeout(startTimer);
      typing = false;
      segIndex = 0;
      charIndex = 0;
      if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
      segments.forEach(function (segment) {
        segment.node.nodeValue = "";
        segment.el.classList.remove("is-typing");
        segment.el.classList.add("is-pending");
      });
      panel.classList.remove("is-complete");
      announceSkipButton(false);
      if (replayBtn) replayBtn.hidden = true;
    }

    function openLetter() {
      if (opened) return;
      opened = true;
      stage.classList.add("is-open");
      panel.classList.add("is-open");
      panel.removeAttribute("inert");
      envelope.setAttribute("aria-expanded", "true");
      envelope.setAttribute("inert", "");
      envelope.tabIndex = -1;

      window.setTimeout(function () {
        try {
          heading.focus({ preventScroll: true });
        } catch (err) {
          heading.focus();
        }
      }, reduceMotion ? 0 : 420);

      if (reduceMotion) {
        fillInstantly();
        announceSkipButton(false);
        if (replayBtn) replayBtn.hidden = true;
      } else {
        startTimer = window.setTimeout(startTyping, 650);
      }
    }

    envelope.addEventListener("click", openLetter);

    if (skipBtn) {
      skipBtn.addEventListener("click", fillInstantly);
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", function () {
        if (!opened) return;
        resetTypedContent();
        scrollToElement(heading);
        startTyping();
      });
    }

    resetLetter = function () {
      window.clearTimeout(typeTimer);
      window.clearTimeout(startTimer);
      typing = false;
      opened = false;
      panel.style.maxHeight = "";
      stage.classList.remove("is-open");
      panel.classList.remove("is-open");
      panel.setAttribute("inert", "");
      envelope.removeAttribute("inert");
      envelope.tabIndex = 0;
      envelope.setAttribute("aria-expanded", "false");
      resetTypedContent();
      if (heading) heading.textContent = greeting;
    };
  }

  /* ==========================================================================
     Memory gallery + lightbox
     ========================================================================== */
  function initGallery() {
    var items = Array.isArray(config.gallery) ? config.gallery : [];
    var grid = doc.getElementById("galleryGrid");
    var dialog = doc.getElementById("lightbox");
    if (!grid) return;
    if (!items.length) {
      grid.remove();
      return;
    }

    var lbImg = doc.getElementById("lightboxImg");
    var lbCaption = doc.getElementById("lightboxCaption");
    var lbCount = doc.getElementById("lightboxCount");
    var lbPrev = doc.getElementById("lightboxPrev");
    var lbNext = doc.getElementById("lightboxNext");
    var lbClose = doc.getElementById("lightboxClose");
    var lbViewport = dialog ? dialog.querySelector(".lightbox__viewport") : null;
    var current = 0;
    var touchStartX = null;

    items.forEach(function (item, index) {
      var card = doc.createElement("button");
      card.type = "button";
      card.className = "polaroid";
      card.style.setProperty("--tilt", ((index % 2 ? 1 : -1) * (1 + (index % 3) * 0.35)).toFixed(2) + "deg");
      card.setAttribute("aria-label", "Open memory: " + (item.caption || "photo " + (index + 1)));

      var frame = doc.createElement("span");
      frame.className = "polaroid__frame";

      var img = doc.createElement("img");
      img.src = item.src;
      img.alt = item.alt || item.caption || "A favorite memory";
      img.loading = "lazy";
      img.decoding = "async";
      if (item.width) img.width = item.width;
      if (item.height) img.height = item.height;
      frame.appendChild(img);

      var caption = doc.createElement("span");
      caption.className = "polaroid__caption";
      caption.textContent = item.caption || "";

      card.appendChild(frame);
      card.appendChild(caption);
      card.addEventListener("click", function () { openLightbox(index); });
      grid.appendChild(card);
    });

    function paintLightbox() {
      var item = items[current];
      if (!item) return;
      lbImg.src = item.src;
      lbImg.alt = item.alt || item.caption || "A favorite memory";
      lbCaption.textContent = item.caption || "";
      lbCount.textContent = current + 1 + " / " + items.length;
      var single = items.length < 2;
      lbPrev.disabled = single;
      lbNext.disabled = single;
    }

    function openLightbox(index) {
      if (!dialog || typeof dialog.showModal !== "function") return;
      current = index;
      paintLightbox();
      if (!dialog.open) dialog.showModal();
      doc.body.classList.add("is-locked");
    }

    function step(delta) {
      if (items.length < 2) return;
      current = (current + delta + items.length) % items.length;
      paintLightbox();
    }

    if (dialog) {
      if (lbClose) lbClose.addEventListener("click", function () { dialog.close(); });
      if (lbPrev) lbPrev.addEventListener("click", function () { step(-1); });
      if (lbNext) lbNext.addEventListener("click", function () { step(1); });

      dialog.addEventListener("close", function () {
        doc.body.classList.remove("is-locked");
      });

      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) dialog.close();
      });

      dialog.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        }
      });

      if (lbViewport && window.PointerEvent) {
        lbViewport.addEventListener("pointerdown", function (event) {
          if (event.pointerType === "mouse") return;
          touchStartX = event.clientX;
        }, { passive: true });
        lbViewport.addEventListener("pointerup", function (event) {
          if (touchStartX === null) return;
          var delta = event.clientX - touchStartX;
          touchStartX = null;
          if (Math.abs(delta) > 44) step(delta > 0 ? -1 : 1);
        }, { passive: true });
        lbViewport.addEventListener("pointercancel", function () { touchStartX = null; });
      }
    }
  }

  /* ==========================================================================
     Finale
     ========================================================================== */
  function initFinale() {
    var finaleCfg = config.finale || {};
    var finale = doc.getElementById("finale");
    var title = doc.getElementById("finaleTitle");
    var message = doc.getElementById("finaleMessage");
    var signature = doc.getElementById("finaleSignature");
    var footerNote = doc.getElementById("footerNote");
    var restart = doc.getElementById("restartBtn");

    if (title && finaleCfg.title) title.textContent = finaleCfg.title;
    if (message && finaleCfg.message) message.textContent = finaleCfg.message;
    if (signature && finaleCfg.signature) signature.textContent = finaleCfg.signature;
    if (footerNote && finaleCfg.footer) footerNote.textContent = finaleCfg.footer;

    if (finale && "IntersectionObserver" in window && !reduceMotion) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          finale.classList.toggle("is-visible", entry.isIntersecting);
        });
      }, { threshold: 0.18 });
      observer.observe(finale);
    } else if (finale) {
      finale.classList.add("is-visible");
    }

    if (restart) {
      restart.addEventListener("click", function () {
        if (resetLetter) resetLetter();
        var welcome = doc.getElementById("welcome");
        var heroTitle = doc.getElementById("heroTitle");
        if (heroTitle) {
          heroTitle.setAttribute("tabindex", "-1");
          try { heroTitle.focus({ preventScroll: true }); } catch (err) { heroTitle.focus(); }
        }
        scrollToElement(welcome);
      });
    }
  }

  /* ==========================================================================
     Sound: header controls + soft click
     ========================================================================== */
  function initSoundControls() {
    var engine = window.AutumnAudio;
    var musicToggle = doc.getElementById("musicToggle");
    var masterMute = doc.getElementById("masterMute");

    if (engine && musicToggle) {
      musicToggle.addEventListener("click", function () { engine.togglePlay(); });
    }
    if (engine && masterMute) {
      masterMute.addEventListener("click", function () { engine.toggleMasterMuted(); });
    }

    if (engine) {
      engine.subscribe(function (state) {
        if (musicToggle) {
          musicToggle.classList.toggle("is-playing", state.playing);
          musicToggle.classList.toggle("is-loading", state.loading);
          var label = state.playing ? "Pause music" : "Play music";
          musicToggle.setAttribute("aria-label", label);
          musicToggle.title = label;
        }
        if (masterMute) {
          masterMute.classList.toggle("is-muted", state.masterMuted);
          masterMute.setAttribute("aria-pressed", String(state.masterMuted));
          var muteLabel = state.masterMuted ? "Unmute all sound" : "Mute all sound";
          masterMute.setAttribute("aria-label", muteLabel);
          masterMute.title = muteLabel;
        }
      });
    }

    /* Soft, synthesized button tick — no extra file, no network request. */
    var context = null;
    function ensureContext() {
      if (context) {
        if (context.state === "suspended") context.resume().catch(function () {});
        return context;
      }
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        context = new Ctor();
      } catch (err) {
        context = null;
      }
      return context;
    }

    function playTick() {
      var engineState = window.AutumnAudio;
      if (!engineState || engineState.isMasterMuted()) return;
      var ctx = ensureContext();
      if (!ctx) return;
      var t = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(740, t);
      osc.frequency.exponentialRampToValueAtTime(330, t + 0.09);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.03, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
      osc.onended = function () {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (err) { /* already disconnected */ }
      };
    }

    doc.addEventListener("pointerdown", function () { ensureContext(); }, { passive: true, once: true });
    doc.addEventListener("click", function (event) {
      var target = event.target.closest("button, a[href]");
      if (!target || target.disabled) return;
      playTick();
    });
  }

  /* ==========================================================================
     Intro veil cleanup
     ========================================================================== */
  function initIntroVeil() {
    var veil = $(".intro-veil");
    if (!veil) return;
    window.setTimeout(function () {
      if (veil.parentNode) veil.parentNode.removeChild(veil);
    }, reduceMotion ? 0 : 2100);
  }

  /* ==========================================================================
     Boot
     ========================================================================== */
  initLeaves();
  initVisibilityPause();
  initLetter();
  initGallery();
  initFinale();
  initReveal();
  initChapterObserver();
  initAnchorNavigation();
  initSoundControls();
  initIntroVeil();
})();
