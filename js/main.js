/**
 * Application Bootstrap — TODAY IS YOUR SPECIAL DAY ✨
 */
(function (global) {
  "use strict";

  function initApp() {
    const audio = new global.AudioController();
    const stage = new global.StageEngine({});
    const gallery = new global.GalleryController(audio);
    const director = new global.SceneDirector(audio, stage, gallery);

    // Keyboard accessibility across scenes and gallery lightbox
    document.addEventListener("keydown", (e) => {
      if (gallery.lightboxOpen) {
        if (e.key === "Escape") gallery.closeLightbox();
        else if (e.key === "ArrowLeft") gallery.prev(true);
        else if (e.key === "ArrowRight") gallery.next(true);
        return;
      }

      if (director.currentScene === 5) {
        if (e.key === "ArrowLeft") gallery.prev();
        else if (e.key === "ArrowRight") gallery.next();
      }
    });

    // Expose controller reference cleanly for diagnostics
    global.__birthdayApp = { audio, stage, gallery, director };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(window);
