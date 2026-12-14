/**
 * GalleryController — Scene 05 Interactive 3D Memories Deck & Enlarged Lightbox
 * Uses strictly supplied, UI-free photographs with zero invented dates/captions.
 */
(function (global) {
  "use strict";

  const MEMORY_PHOTOS = [
    { src: "assets/photos/photo2_garden_smile.jpg", alt: "Smruti smiling in garden greenery", pos: "center 25%" },
    { src: "assets/photos/photo4_blue_saree.jpg", alt: "Smruti in a royal blue saree", pos: "center 20%" },
    { src: "assets/photos/photo5_sunlit_portrait.jpg", alt: "Smruti in warm golden sunlight", pos: "center 24%" },
    { src: "assets/photos/photo3_grass_portrait.jpg", alt: "Smruti seated outdoors in a floral dress", pos: "center 22%" },
    { src: "assets/photos/photo8_red_saree_smile.jpg", alt: "Smruti smiling in a crimson patterned saree", pos: "center 24%" },
    { src: "assets/photos/photo6_bw_closeup.jpg", alt: "Smruti monochrome portrait", pos: "center 22%" },
    { src: "assets/photos/photo9_red_saree_full.jpg", alt: "Smruti standing portrait in red saree", pos: "center 18%" },
    { src: "assets/photos/photo7_bw_standing.jpg", alt: "Smruti standing monochrome portrait", pos: "center 18%" },
  ];

  class GalleryController {
    constructor(audio) {
      this.audio = audio;
      this.currentIndex = 0;
      this.lightboxOpen = false;
      this.touchStartX = 0;
      this.touchStartY = 0;

      this.track = document.getElementById("gallery-track");
      this.viewport = document.getElementById("gallery-viewport");
      this.dotsWrap = document.getElementById("gallery-dots");
      this.btnPrev = document.getElementById("btn-gallery-prev");
      this.btnNext = document.getElementById("btn-gallery-next");

      // Lightbox DOM
      this.lightbox = document.getElementById("gallery-lightbox");
      this.lightboxBackdrop = document.getElementById("lightbox-backdrop");
      this.lightboxImg = document.getElementById("lightbox-img");
      this.lightboxCounter = document.getElementById("lightbox-counter");
      this.btnLbClose = document.getElementById("btn-lightbox-close");
      this.btnLbPrev = document.getElementById("btn-lightbox-prev");
      this.btnLbNext = document.getElementById("btn-lightbox-next");
      this.lightboxFrame = document.getElementById("lightbox-img-frame");

      this.cards = [];
      this.dots = [];

      this._render();
      this._bindEvents();
      this.layoutDeck(false);
    }

    _render() {
      if (!this.track || !this.dotsWrap) return;

      this.track.innerHTML = "";
      this.dotsWrap.innerHTML = "";
      this.cards = [];
      this.dots = [];

      MEMORY_PHOTOS.forEach((photo, idx) => {
        const card = document.createElement("div");
        card.className = "memory-card";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", `View memory photo ${idx + 1} of ${MEMORY_PHOTOS.length}`);

        const media = document.createElement("div");
        media.className = "memory-card-media";

        const img = document.createElement("img");
        img.src = photo.src;
        img.alt = photo.alt;
        img.loading = idx < 3 ? "eager" : "lazy";
        img.style.objectPosition = photo.pos;
        img.draggable = false;

        media.appendChild(img);
        card.appendChild(media);
        card.addEventListener("click", () => {
          if (idx === this.currentIndex) {
            this.openLightbox(idx);
          } else {
            this.goTo(idx);
          }
        });
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (idx === this.currentIndex) this.openLightbox(idx);
            else this.goTo(idx);
          }
        });

        this.track.appendChild(card);
        this.cards.push(card);

        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "gallery-dot";
        dot.setAttribute("aria-label", `Go to photo ${idx + 1}`);
        dot.addEventListener("click", () => this.goTo(idx));
        this.dotsWrap.appendChild(dot);
        this.dots.push(dot);
      });
    }

    _bindEvents() {
      if (this.btnPrev) {
        this.btnPrev.addEventListener("click", () => this.prev());
      }
      if (this.btnNext) {
        this.btnNext.addEventListener("click", () => this.next());
      }

      // Swipe support on gallery deck
      if (this.viewport) {
        this.viewport.addEventListener(
          "touchstart",
          (e) => {
            if (e.touches[0]) {
              this.touchStartX = e.touches[0].clientX;
              this.touchStartY = e.touches[0].clientY;
            }
          },
          { passive: true }
        );
        this.viewport.addEventListener(
          "touchend",
          (e) => {
            if (!e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - this.touchStartX;
            const dy = e.changedTouches[0].clientY - this.touchStartY;
            if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
              if (dx < 0) this.next();
              else this.prev();
            }
          },
          { passive: true }
        );
      }

      // Lightbox controls + swipe
      if (this.btnLbClose) {
        this.btnLbClose.addEventListener("click", () => this.closeLightbox());
      }
      if (this.lightboxBackdrop) {
        this.lightboxBackdrop.addEventListener("click", () => this.closeLightbox());
      }
      if (this.btnLbPrev) {
        this.btnLbPrev.addEventListener("click", () => this.prev(true));
      }
      if (this.btnLbNext) {
        this.btnLbNext.addEventListener("click", () => this.next(true));
      }
      if (this.lightbox) {
        this.lightbox.addEventListener(
          "touchstart",
          (e) => {
            if (e.touches[0]) this.touchStartX = e.touches[0].clientX;
          },
          { passive: true }
        );
        this.lightbox.addEventListener(
          "touchend",
          (e) => {
            if (!e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - this.touchStartX;
            if (Math.abs(dx) > 40) {
              if (dx < 0) this.next(true);
              else this.prev(true);
            }
          },
          { passive: true }
        );
      }

      window.addEventListener("resize", () => this.layoutDeck(false));
    }

    goTo(index, fromLightbox) {
      const total = MEMORY_PHOTOS.length;
      this.currentIndex = ((index % total) + total) % total;
      if (this.audio) this.audio.playSfx("click");
      this.layoutDeck(true);
      if (this.lightboxOpen || fromLightbox) {
        this._syncLightboxImage();
      }
    }

    next(fromLightbox) {
      this.goTo(this.currentIndex + 1, fromLightbox);
    }

    prev(fromLightbox) {
      this.goTo(this.currentIndex - 1, fromLightbox);
    }

    preloadAll() {
      this.cards.forEach((card) => {
        const img = card.querySelector("img");
        if (img && img.loading === "lazy") {
          img.loading = "eager";
        }
      });
    }

    layoutDeck(animate) {
      const isCompact = window.innerWidth <= 600;
      const spreadX = isCompact ? 115 : 195;

      this.cards.forEach((card, idx) => {
        let offset = idx - this.currentIndex;
        const total = MEMORY_PHOTOS.length;
        if (offset > total / 2) offset -= total;
        if (offset < -total / 2) offset += total;

        const abs = Math.abs(offset);
        const visible = abs <= 2;
        const x = offset * spreadX;
        const z = -abs * 130;
        const scale = Math.max(0.68, 1 - abs * 0.16);
        const rotY = offset * (isCompact ? -14 : -18);
        const rotZ = offset * 2.2;
        const opacity = visible ? (abs === 0 ? 1 : abs === 1 ? 0.72 : 0.36) : 0;

        card.classList.toggle("is-current", offset === 0);
        card.style.zIndex = String(10 - abs);
        card.style.pointerEvents = visible ? "auto" : "none";

        if (typeof gsap !== "undefined" && animate) {
          gsap.to(card, {
            xPercent: -50,
            yPercent: -50,
            x,
            z,
            scale,
            rotationY: rotY,
            rotationZ: rotZ,
            opacity,
            duration: 0.55,
            ease: "power3.out",
          });
        } else {
          if (typeof gsap !== "undefined") {
            gsap.set(card, {
              xPercent: -50,
              yPercent: -50,
              x,
              z,
              scale,
              rotationY: rotY,
              rotationZ: rotZ,
              opacity,
            });
          } else {
            card.style.transform = `translate3d(-50%, -50%, 0) translateX(${x}px) scale(${scale})`;
            card.style.opacity = String(opacity);
          }
        }
      });

      this.dots.forEach((dot, idx) => {
        dot.classList.toggle("is-active", idx === this.currentIndex);
      });
    }

    openLightbox(idx) {
      if (!this.lightbox) return;
      this.currentIndex = idx;
      this.lightboxOpen = true;
      this._syncLightboxImage();
      this.lightbox.classList.remove("hidden");
      if (this.audio) this.audio.playSfx("photo");
      if (typeof gsap !== "undefined" && this.lightboxFrame) {
        gsap.fromTo(
          this.lightboxFrame,
          { scale: 0.86, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" }
        );
      }
    }

    _syncLightboxImage() {
      const photo = MEMORY_PHOTOS[this.currentIndex];
      if (!photo || !this.lightboxImg) return;
      this.lightboxImg.src = photo.src;
      this.lightboxImg.alt = photo.alt;
      if (this.lightboxCounter) {
        this.lightboxCounter.textContent = `${this.currentIndex + 1} / ${MEMORY_PHOTOS.length}`;
      }
    }

    closeLightbox() {
      if (!this.lightbox || !this.lightboxOpen) return;
      this.lightboxOpen = false;
      this.lightbox.classList.add("hidden");
    }
  }

  global.GalleryController = GalleryController;
})(window);
