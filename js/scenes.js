/**
 * SceneDirector — Interactive 8-Scene Narrative Controller & Timelines
 * Preserves exact wording, enforces non-skipping flow, prevents double-click glitches.
 */
(function (global) {
  "use strict";

  // Exact verbatim letter wording required by Tanuss
  const LETTER_PARAGRAPHS = [
    "Hey Smruti! ❤️",
    "Aaj ka din tumhare liye bahut special hai, aur meri wish hai ki tumhari life hamesha khushiyon se bhari rahe.",
    "Tumhari smile hamesha aise hi bani rahe, tumhare saare dreams poore hon aur tumhe life mein woh sab mile jo tum deserve karti ho.",
    "Aur haan, agar kabhi meri kisi baat se tumhe bura laga ho, ya maine unknowingly tumhara dil dukhaya ho, toh I'm genuinely sorry.",
    "Mera kabhi bhi tumhe hurt karne ka intention nahi tha. Main bas chahta hoon ki meri wajah se tumhari smile kabhi kam na ho.",
    "You genuinely matter to me, and I hope you always stay happy.",
    "Hamesha smile karti rehna, apne dreams follow karna aur kabhi apni beautiful smile khona mat.",
    "Once again, Happiest Birthday, Smruti! 🎂❤️",
  ];

  class SceneDirector {
    constructor(audio, stage, gallery) {
      this.audio = audio;
      this.stage = stage;
      this.gallery = gallery;

      this.currentScene = 1;
      this.totalScenes = 8;
      this.isTransitioning = false;
      this.typingTimer = null;
      this.letterOpened = false;
      this.letterFinished = false;
      this.activeTimelines = [];

      this.btnPrevScene = document.getElementById("btn-prev-scene");
      this.sceneCounter = document.getElementById("scene-counter");
      this.sceneDotsWrap = document.getElementById("scene-dots");

      this._initHudDots();
      this._buildFinaleLetters();
      this._bindSceneControls();
      this.enterScene(1, true);
    }

    _initHudDots() {
      if (!this.sceneDotsWrap) return;
      this.sceneDotsWrap.innerHTML = "";
      this.hudDots = [];
      for (let i = 1; i <= this.totalScenes; i++) {
        const d = document.createElement("span");
        d.className = "scene-dot";
        this.sceneDotsWrap.appendChild(d);
        this.hudDots.push(d);
      }
    }

    _buildFinaleLetters() {
      const sig = document.getElementById("finale-signature");
      if (!sig) return;
      sig.innerHTML = "";
      const text = "TanussXCoder";
      for (const ch of text) {
        const span = document.createElement("span");
        span.className = "finale-char";
        span.textContent = ch;
        sig.appendChild(span);
      }
    }

    _bindSceneControls() {
      // Persistent Back button
      if (this.btnPrevScene) {
        this.btnPrevScene.addEventListener("click", () => {
          if (this.currentScene > 1) {
            this.audio.playSfx("click");
            this.goToScene(this.currentScene - 1);
          }
        });
      }

      // Scene 01 -> Scene 02
      const btnOpen = document.getElementById("btn-open-surprise");
      if (btnOpen) {
        btnOpen.addEventListener("click", () => {
          if (this.isTransitioning) return;
          this.audio.playSfx("unwrap");
          this.audio.startOnFirstInteraction();
          this.stage.burstParticles(window.innerWidth / 2, window.innerHeight * 0.62, 55);
          this.goToScene(2);
        });
      }

      // Scene 02 — Interactive 3D Gift Box
      const handleGiftInteract = () => {
        if (this.isTransitioning || this.currentScene !== 2) return;
        if (!this.stage.giftOpened) {
          this.audio.playSfx("unwrap");
          this.stage.unwrapGift();
          const hint = document.getElementById("gift-tap-hint");
          const label = document.getElementById("gift-btn-label");
          if (hint) hint.textContent = "A glow awaits inside...";
          if (label) label.textContent = "REVEAL THE SURPRISE ✨";
        } else {
          this.audio.playSfx("transition");
          this.goToScene(3);
        }
      };

      const btnUnwrap = document.getElementById("btn-unwrap-gift");
      const giftHitbox = document.getElementById("gift-hitbox");
      if (btnUnwrap) btnUnwrap.addEventListener("click", handleGiftInteract);
      if (giftHitbox) {
        giftHitbox.addEventListener("click", handleGiftInteract);
        giftHitbox.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleGiftInteract();
          }
        });
      }
      this.stage.onGiftClick = handleGiftInteract;

      // Scene 03 -> Scene 04 + 3D Photo Tilt Parallax
      const btnToLetter = document.getElementById("btn-to-letter");
      if (btnToLetter) {
        btnToLetter.addEventListener("click", () => {
          this.audio.playSfx("transition");
          this.goToScene(4);
        });
      }

      const frameWrap = document.getElementById("hero-frame-wrap");
      const frame3d = document.getElementById("hero-frame-3d");
      if (frameWrap && frame3d) {
        frameWrap.addEventListener("mousemove", (e) => {
          const rect = frameWrap.getBoundingClientRect();
          const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -12;
          const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
          frame3d.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        });
        frameWrap.addEventListener("mouseleave", () => {
          frame3d.style.transform = "rotateX(0deg) rotateY(0deg)";
        });
      }

      // Scene 04 — Envelope & Emotional Letter Reveal
      const env3d = document.getElementById("envelope-3d");
      const btnOpenEnv = document.getElementById("btn-open-envelope");
      const triggerEnvelopeOpen = () => {
        if (this.isTransitioning || this.letterOpened || this.currentScene !== 4) return;
        this._openEnvelopeAndLetter();
      };
      if (btnOpenEnv) btnOpenEnv.addEventListener("click", triggerEnvelopeOpen);
      if (env3d) {
        env3d.addEventListener("click", triggerEnvelopeOpen);
        env3d.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerEnvelopeOpen();
          }
        });
      }

      const btnSkipTyping = document.getElementById("btn-skip-typing");
      if (btnSkipTyping) {
        btnSkipTyping.addEventListener("click", () => {
          this.audio.playSfx("click");
          this._finishLetterInstantly();
        });
      }

      const btnToGallery = document.getElementById("btn-to-gallery");
      if (btnToGallery) {
        btnToGallery.addEventListener("click", () => {
          this.audio.playSfx("transition");
          this.goToScene(5);
        });
      }

      // Scene 05 -> Scene 06
      const btnToCake = document.getElementById("btn-to-cake");
      if (btnToCake) {
        btnToCake.addEventListener("click", () => {
          this.audio.playSfx("transition");
          this.goToScene(6);
        });
      }

      // Scene 06 — 3D Birthday Cake Celebration
      const handleWish = () => {
        if (this.isTransitioning || this.currentScene !== 6) return;
        if (!this.stage.cakeWished) {
          this.audio.playSfx("celebrate");
          this.stage.makeWishCelebration();
          const banner = document.getElementById("celebration-banner");
          const label = document.getElementById("cake-btn-label");
          const subtitle = document.getElementById("cake-subtitle");
          if (subtitle) subtitle.classList.add("hidden");
          if (banner) {
            banner.classList.remove("hidden");
            if (typeof gsap !== "undefined") {
              gsap.fromTo(banner, { opacity: 0, y: 12, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "back.out(1.6)" });
            }
          }
          if (label) label.textContent = "CONTINUE ✨";
        } else {
          this.audio.playSfx("transition");
          this.goToScene(7);
        }
      };

      const btnMakeWish = document.getElementById("btn-make-wish");
      const cakeHitbox = document.getElementById("cake-hitbox");
      if (btnMakeWish) btnMakeWish.addEventListener("click", handleWish);
      if (cakeHitbox) {
        cakeHitbox.addEventListener("click", handleWish);
        cakeHitbox.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleWish();
          }
        });
      }
      this.stage.onCakeClick = handleWish;

      // Scene 07 -> Scene 08
      const btnToFinale = document.getElementById("btn-to-finale");
      if (btnToFinale) {
        btnToFinale.addEventListener("click", () => {
          this.audio.playSfx("transition");
          this.goToScene(8);
        });
      }

      // Scene 08 Replay Experience -> Clean Reset to Scene 01
      const btnReplay = document.getElementById("btn-replay");
      if (btnReplay) {
        btnReplay.addEventListener("click", () => {
          this.audio.playSfx("unwrap");
          this._resetAllInteractiveState();
          this.goToScene(1);
        });
      }
    }

    _clearTimelines() {
      this.activeTimelines.forEach((tl) => {
        if (tl && typeof tl.kill === "function") tl.kill();
      });
      this.activeTimelines = [];
      if (this.typingTimer) {
        clearTimeout(this.typingTimer);
        this.typingTimer = null;
      }
    }

    _resetAllInteractiveState() {
      this.stage.resetGift();
      const giftHint = document.getElementById("gift-tap-hint");
      const giftBtnLabel = document.getElementById("gift-btn-label");
      if (giftHint) giftHint.textContent = "Tap the gift box or button below";
      if (giftBtnLabel) giftBtnLabel.textContent = "UNWRAP YOUR GIFT 🎁";

      this._resetLetterScene();

      this.stage.resetCake();
      const banner = document.getElementById("celebration-banner");
      const cakeSub = document.getElementById("cake-subtitle");
      const cakeBtnLabel = document.getElementById("cake-btn-label");
      if (banner) banner.classList.add("hidden");
      if (cakeSub) cakeSub.classList.remove("hidden");
      if (cakeBtnLabel) cakeBtnLabel.textContent = "MAKE A WISH ✨";

      if (this.gallery) {
        this.gallery.closeLightbox();
        this.gallery.goTo(0);
      }
    }

    goToScene(targetNum) {
      if (this.isTransitioning || targetNum === this.currentScene) return;
      if (targetNum < 1 || targetNum > this.totalScenes) return;

      const prevEl = document.getElementById(`scene-${this.currentScene}`);
      const nextEl = document.getElementById(`scene-${targetNum}`);
      if (!nextEl) return;

      this.isTransitioning = true;
      this._clearTimelines();

      if (this.gallery && this.gallery.lightboxOpen) {
        this.gallery.closeLightbox();
      }

      if (typeof gsap !== "undefined" && prevEl) {
        gsap.to(prevEl, {
          opacity: 0,
          scale: 0.97,
          duration: 0.55,
          ease: "power2.inOut",
          onComplete: () => {
            prevEl.classList.remove("is-active");
            gsap.set(prevEl, { clearProps: "transform" });
            this._activateNextScene(targetNum, nextEl);
          },
        });
      } else {
        if (prevEl) prevEl.classList.remove("is-active");
        this._activateNextScene(targetNum, nextEl);
      }
    }

    _activateNextScene(targetNum, nextEl) {
      this.currentScene = targetNum;
      nextEl.classList.add("is-active");
      this.enterScene(targetNum, false);
      if (typeof gsap !== "undefined") {
        gsap.fromTo(
          nextEl,
          { opacity: 0, scale: 1.02 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.65,
            ease: "power2.out",
            onComplete: () => {
              this.isTransitioning = false;
            },
          }
        );
      } else {
        nextEl.style.opacity = "1";
        this.isTransitioning = false;
      }
    }

    enterScene(num, immediate) {
      document.body.setAttribute("data-active-scene", String(num));
      this.stage.setScene(num);
      this.audio.setSceneMood(num);

      if (this.btnPrevScene) {
        this.btnPrevScene.classList.toggle("hidden", num === 1);
      }
      if (this.sceneCounter) {
        this.sceneCounter.textContent = `${String(num).padStart(2, "0")} / ${String(this.totalScenes).padStart(2, "0")}`;
      }
      if (this.hudDots) {
        this.hudDots.forEach((dot, idx) => {
          const s = idx + 1;
          dot.classList.toggle("is-active", s === num);
          dot.classList.toggle("is-past", s < num);
        });
      }

      if (num === 1) this._animateScene1(immediate);
      else if (num === 2) this._animateScene2();
      else if (num === 3) this._animateScene3();
      else if (num === 4) this._prepareScene4();
      else if (num === 5) this._animateScene5();
      else if (num === 6) this._animateScene6();
      else if (num === 7) this._animateScene7();
      else if (num === 8) this._animateScene8();
    }

    _animateScene1(immediate) {
      if (typeof gsap === "undefined") return;
      const elems = [
        "#scene-1 .welcome-eyebrow",
        "#scene-1 .welcome-title",
        "#scene-1 .lead-line",
        "#scene-1 .sub-line",
        "#scene-1 .cta-wrap",
      ];
      const tl = gsap.timeline();
      tl.fromTo(
        elems,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: immediate ? 0.9 : 0.75,
          stagger: 0.14,
          ease: "power3.out",
        }
      );
      this.activeTimelines.push(tl);
    }

    _animateScene2() {
      if (typeof gsap === "undefined") return;
      const tl = gsap.timeline();
      tl.fromTo(
        "#scene-2 .gift-content-card",
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 0.75, ease: "power3.out", delay: 0.25 }
      );
      this.activeTimelines.push(tl);
    }

    _animateScene3() {
      const portrait = document.getElementById("hero-portrait-img");
      const sweep = document.getElementById("hero-light-sweep");
      if (portrait) portrait.classList.add("is-blurred");

      this.audio.playSfx("photo");
      if (typeof gsap === "undefined") {
        if (portrait) portrait.classList.remove("is-blurred");
        return;
      }

      const tl = gsap.timeline();
      tl.fromTo(
        "#hero-frame-wrap",
        { opacity: 0, scale: 0.9, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "power3.out" }
      );

      if (portrait) {
        tl.to(
          portrait,
          {
            filter: "blur(0px) brightness(1)",
            scale: 1.0,
            duration: 1.35,
            ease: "power2.out",
            onComplete: () => portrait.classList.remove("is-blurred"),
          },
          "-=0.35"
        );
      }

      if (sweep) {
        tl.fromTo(
          sweep,
          { xPercent: -140 },
          { xPercent: 180, duration: 1.15, ease: "power2.inOut" },
          "-=0.85"
        );
      }

      tl.fromTo(
        ["#photo-line-1", "#photo-line-2", "#scene-3 .cta-wrap"],
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.14, ease: "power2.out" },
        "-=0.95"
      );
      this.activeTimelines.push(tl);
    }

    _resetLetterScene() {
      this.letterOpened = false;
      this.letterFinished = false;
      if (this.typingTimer) {
        clearTimeout(this.typingTimer);
        this.typingTimer = null;
      }

      const envStage = document.getElementById("envelope-stage");
      const sheetWrap = document.getElementById("letter-sheet-wrap");
      const typedBody = document.getElementById("letter-typed-body");
      const sigBlock = document.getElementById("letter-signature-block");
      const ctaWrap = document.getElementById("letter-cta-wrap");
      const btnSkip = document.getElementById("btn-skip-typing");
      const flap = document.getElementById("env-flap");
      const seal = document.getElementById("env-seal");

      if (envStage) envStage.classList.remove("hidden");
      if (sheetWrap) sheetWrap.classList.add("hidden");
      if (typedBody) typedBody.innerHTML = "";
      if (sigBlock) sigBlock.classList.add("hidden");
      if (ctaWrap) ctaWrap.classList.add("hidden");
      if (btnSkip) btnSkip.classList.remove("hidden");
      if (flap && typeof gsap !== "undefined") gsap.set(flap, { rotationX: 0 });
      if (seal && typeof gsap !== "undefined") gsap.set(seal, { scale: 1, opacity: 1 });
    }

    _prepareScene4() {
      if (!this.letterOpened && typeof gsap !== "undefined") {
        const tl = gsap.timeline();
        tl.fromTo(
          ["#envelope-3d", "#scene-4 .env-prompt", "#btn-open-envelope"],
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.14, ease: "power3.out" }
        );
        this.activeTimelines.push(tl);
      }
    }

    _openEnvelopeAndLetter() {
      this.letterOpened = true;
      this.audio.playSfx("envelope");

      const envStage = document.getElementById("envelope-stage");
      const sheetWrap = document.getElementById("letter-sheet-wrap");
      const flap = document.getElementById("env-flap");
      const seal = document.getElementById("env-seal");

      if (typeof gsap !== "undefined" && flap && seal && envStage && sheetWrap) {
        const tl = gsap.timeline();
        tl.to(seal, { scale: 0, opacity: 0, duration: 0.3, ease: "back.in(1.8)" })
          .to(flap, { rotationX: -175, duration: 0.65, ease: "power2.inOut" })
          .to("#envelope-3d", { scale: 1.08, y: -14, duration: 0.45, ease: "power2.out" }, "-=0.2")
          .to(envStage, {
            opacity: 0,
            y: -18,
            duration: 0.45,
            onComplete: () => {
              envStage.classList.add("hidden");
              gsap.set(envStage, { opacity: 1, y: 0 });
              sheetWrap.classList.remove("hidden");
              gsap.fromTo(
                "#letter-paper",
                { opacity: 0, y: 36, scale: 0.94 },
                {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.7,
                  ease: "power3.out",
                  onComplete: () => this._startLetterTyping(),
                }
              );
            },
          });
        this.activeTimelines.push(tl);
      } else {
        if (envStage) envStage.classList.add("hidden");
        if (sheetWrap) sheetWrap.classList.remove("hidden");
        this._finishLetterInstantly();
      }
    }

    _startLetterTyping() {
      const container = document.getElementById("letter-typed-body");
      const scrollArea = document.getElementById("letter-scroll-area");
      if (!container) return;

      container.innerHTML = "";
      let pIdx = 0;
      let wordIdx = 0;
      let currentP = null;
      let words = [];

      const step = () => {
        if (this.letterFinished) return;
        if (pIdx >= LETTER_PARAGRAPHS.length) {
          this._revealSignatureAndButton();
          return;
        }

        if (!currentP) {
          currentP = document.createElement("p");
          currentP.className = "letter-paragraph" + (pIdx === 0 ? " is-greeting" : "");
          container.appendChild(currentP);
          words = LETTER_PARAGRAPHS[pIdx].split(" ");
          wordIdx = 0;
        }

        if (wordIdx < words.length) {
          currentP.textContent += (wordIdx === 0 ? "" : " ") + words[wordIdx];
          wordIdx++;
          if (scrollArea) {
            scrollArea.scrollTop = scrollArea.scrollHeight;
          }
          this.typingTimer = setTimeout(step, 58);
        } else {
          pIdx++;
          currentP = null;
          this.typingTimer = setTimeout(step, 260);
        }
      };

      step();
    }

    _finishLetterInstantly() {
      if (this.typingTimer) {
        clearTimeout(this.typingTimer);
        this.typingTimer = null;
      }
      const container = document.getElementById("letter-typed-body");
      if (container) {
        container.innerHTML = "";
        LETTER_PARAGRAPHS.forEach((text, idx) => {
          const p = document.createElement("p");
          p.className = "letter-paragraph" + (idx === 0 ? " is-greeting" : "");
          p.textContent = text;
          container.appendChild(p);
        });
      }
      this._revealSignatureAndButton();
    }

    _revealSignatureAndButton() {
      if (this.letterFinished) return;
      this.letterFinished = true;

      const sigBlock = document.getElementById("letter-signature-block");
      const heart = document.getElementById("sig-heart");
      const ctaWrap = document.getElementById("letter-cta-wrap");
      const btnSkip = document.getElementById("btn-skip-typing");
      const scrollArea = document.getElementById("letter-scroll-area");

      if (btnSkip) btnSkip.classList.add("hidden");
      if (sigBlock) sigBlock.classList.remove("hidden");
      if (ctaWrap) ctaWrap.classList.remove("hidden");
      if (heart) heart.classList.add("is-beating");

      if (scrollArea) {
        setTimeout(() => {
          scrollArea.scrollTop = scrollArea.scrollHeight;
        }, 60);
      }

      if (typeof gsap !== "undefined") {
        gsap.fromTo(
          [sigBlock, ctaWrap],
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.25, ease: "power2.out" }
        );
      }
    }

    _animateScene5() {
      if (this.gallery) {
        this.gallery.preloadAll();
        this.gallery.layoutDeck(true);
      }
      if (typeof gsap === "undefined") return;
      const tl = gsap.timeline();
      tl.fromTo(
        ["#scene-5 .gallery-header", "#scene-5 .gallery-deck-wrap", "#scene-5 .gallery-footer"],
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.7, stagger: 0.14, ease: "power3.out" }
      );
      this.activeTimelines.push(tl);
    }

    _animateScene6() {
      if (typeof gsap === "undefined") return;
      const tl = gsap.timeline();
      tl.fromTo(
        "#scene-6 .cake-content-card",
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.75, ease: "power3.out", delay: 0.25 }
      );
      this.activeTimelines.push(tl);
    }

    _animateScene7() {
      if (typeof gsap === "undefined") return;
      const elems = document.querySelectorAll("#scene-7 [data-blessing]");
      const tl = gsap.timeline();
      tl.fromTo(
        elems,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.85, stagger: 0.38, ease: "power3.out" }
      );
      this.activeTimelines.push(tl);
    }

    _animateScene8() {
      if (typeof gsap === "undefined") return;
      const tl = gsap.timeline();
      tl.fromTo("#finale-preface", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" })
        .fromTo("#finale-credit-wrap .finale-sublabel", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, "-=0.15")
        .fromTo(
          "#finale-signature .finale-char",
          { opacity: 0, y: 20, rotateX: -55 },
          { opacity: 1, y: 0, rotateX: 0, duration: 0.55, stagger: 0.045, ease: "back.out(1.4)" },
          "-=0.2"
        )
        .fromTo("#finale-closing", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" }, "-=0.1")
        .fromTo("#finale-replay-wrap", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, "-=0.2");
      this.activeTimelines.push(tl);
    }
  }

  global.SceneDirector = SceneDirector;
})(window);
