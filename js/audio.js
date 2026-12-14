/**
 * AudioController — Persistent Birthday Song + Subtle Web Audio Sound Effects
 * Preserves original song quality across all scenes without restarting on transitions.
 * Calls play() synchronously inside user-gesture handlers for iOS/Android compatibility.
 */
(function (global) {
  "use strict";

  const SONG_PATH = "assets/music/birthday_song.mp3";

  class AudioController {
    constructor() {
      this.ctx = null;
      this.audioEl = null;
      this.songAvailable = false;
      this.songErrored = false;
      this.hasInteracted = false;
      this.userPaused = false;
      this.isPlaying = false;
      this.isMuted = false;
      this.targetVolume = 0.72;
      this.fadeRaf = null;
      this.sceneMoodMultiplier = 1.0;

      // DOM elements
      this.btnToggle = document.getElementById("btn-music-toggle");
      this.btnMute = document.getElementById("btn-mute");
      this.vinylDisc = document.getElementById("vinyl-disc");
      this.statusText = document.getElementById("music-status-text");
      this.volumeSlider = document.getElementById("volume-slider");
      this.iconSoundOn = document.getElementById("icon-sound-on");
      this.iconSoundOff = document.getElementById("icon-sound-off");
      this.audioNotice = document.getElementById("audio-missing-note");
      this.btnDismissNotice = document.getElementById("btn-dismiss-audio-note");

      this._initSongElement();
      this._bindEvents();
    }

    _initSongElement() {
      const audio = new Audio();
      audio.src = SONG_PATH;
      audio.preload = "auto";
      audio.loop = false;
      audio.playsInline = true;
      audio.volume = 0;

      audio.addEventListener("loadedmetadata", () => {
        this.songAvailable = true;
        this.songErrored = false;
        if (this.audioNotice) this.audioNotice.classList.add("hidden");
        this._updateUI();
      });

      audio.addEventListener("canplay", () => {
        this.songAvailable = true;
        this.songErrored = false;
      });

      audio.addEventListener("ended", () => {
        this.isPlaying = false;
        this._updateUI();
      });

      audio.addEventListener("error", () => {
        this.songAvailable = false;
        this.songErrored = true;
        this.isPlaying = false;
        this._handleMissingSong();
        this._updateUI();
      });

      this.audioEl = audio;
    }

    _bindEvents() {
      if (this.btnToggle) {
        this.btnToggle.addEventListener("click", () => {
          this.playSfx("click");
          this.toggleMusic();
        });
      }

      if (this.btnMute) {
        this.btnMute.addEventListener("click", () => {
          this.toggleMute();
        });
      }

      if (this.volumeSlider) {
        this.volumeSlider.addEventListener("input", (e) => {
          const val = parseFloat(e.target.value);
          this.setVolume(Number.isFinite(val) ? val : 0.72);
        });
      }

      if (this.btnDismissNotice && this.audioNotice) {
        this.btnDismissNotice.addEventListener("click", () => {
          this.audioNotice.classList.add("hidden");
        });
      }
    }

    _ensureWebAudio() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _handleMissingSong() {
      if (this.statusText) {
        this.statusText.textContent = "Song File Pending";
      }
      if (this.audioNotice && this.hasInteracted) {
        this.audioNotice.classList.remove("hidden");
        clearTimeout(this.noticeTimer);
        this.noticeTimer = setTimeout(() => {
          if (this.audioNotice) this.audioNotice.classList.add("hidden");
        }, 4200);
      }
    }

    startOnFirstInteraction() {
      this._ensureWebAudio();
      this.hasInteracted = true;

      if (!this.audioEl || this.songErrored) {
        this._handleMissingSong();
        this._updateUI();
        return Promise.resolve(false);
      }

      if (this.isPlaying || this.userPaused || this.audioEl.currentTime > 0) {
        return Promise.resolve(true);
      }

      this.audioEl.muted = this.isMuted;
      this.audioEl.volume = 0;

      // Trigger play() synchronously inside user-gesture handler for mobile browsers
      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        return playPromise
          .then(() => {
            this.songAvailable = true;
            this.isPlaying = true;
            this._fadeVolumeTo(this.isMuted ? 0 : this._effectiveVolume(), 2200);
            this._updateUI();
            return true;
          })
          .catch(() => {
            this.isPlaying = false;
            if (this.songErrored) this._handleMissingSong();
            this._updateUI();
            return false;
          });
      }

      this.isPlaying = true;
      this._fadeVolumeTo(this.isMuted ? 0 : this._effectiveVolume(), 2200);
      this._updateUI();
      return Promise.resolve(true);
    }

    toggleMusic() {
      this._ensureWebAudio();
      this.hasInteracted = true;

      if (!this.audioEl || this.songErrored) {
        this._handleMissingSong();
        return Promise.resolve(false);
      }

      if (this.isPlaying && !this.audioEl.paused) {
        if (this.fadeRaf) {
          cancelAnimationFrame(this.fadeRaf);
          this.fadeRaf = null;
        }
        this.audioEl.pause();
        this.isPlaying = false;
        this.userPaused = true;
        this._updateUI();
        return Promise.resolve(false);
      }

      if (this.audioEl.ended) {
        this.audioEl.currentTime = 0;
      }
      this.userPaused = false;
      this.audioEl.muted = this.isMuted;
      if (this.audioEl.currentTime === 0) {
        this.audioEl.volume = 0;
      }

      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        return playPromise
          .then(() => {
            this.songAvailable = true;
            this.isPlaying = true;
            this._fadeVolumeTo(this.isMuted ? 0 : this._effectiveVolume(), 900);
            this._updateUI();
            return true;
          })
          .catch(() => {
            this.isPlaying = false;
            this._updateUI();
            return false;
          });
      }

      this.isPlaying = true;
      this._fadeVolumeTo(this.isMuted ? 0 : this._effectiveVolume(), 900);
      this._updateUI();
      return Promise.resolve(true);
    }

    toggleMute() {
      this._ensureWebAudio();
      this.isMuted = !this.isMuted;
      if (this.audioEl) {
        this.audioEl.muted = this.isMuted;
        this._fadeVolumeTo(this.isMuted ? 0 : this._effectiveVolume(), 280);
      }
      this._updateUI();
    }

    setVolume(val) {
      this.targetVolume = Math.max(0, Math.min(1, val));
      if (this.targetVolume > 0 && this.isMuted) {
        this.isMuted = false;
      }
      if (this.audioEl) {
        this.audioEl.muted = this.isMuted;
        if (!this.isMuted) {
          this.audioEl.volume = this._effectiveVolume();
        }
      }
      this._updateUI();
    }

    setSceneMood(sceneNum) {
      // Gently swell audio during peak emotional/celebration scenes
      const swells = { 1: 0.92, 2: 0.96, 3: 1.0, 4: 0.88, 5: 0.96, 6: 1.08, 7: 1.02, 8: 0.9 };
      this.sceneMoodMultiplier = swells[sceneNum] || 1.0;
      if (this.audioEl && this.isPlaying && !this.isMuted) {
        this._fadeVolumeTo(this._effectiveVolume(), 1100);
      }
    }

    _effectiveVolume() {
      return Math.max(0, Math.min(1, this.targetVolume * this.sceneMoodMultiplier));
    }

    _fadeVolumeTo(target, durationMs) {
      if (!this.audioEl) return;
      if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);

      const startVol = this.audioEl.volume;
      const startTime = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
        const eased = 1 - Math.pow(1 - t, 3);
        this.audioEl.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
        if (t < 1) {
          this.fadeRaf = requestAnimationFrame(step);
        } else {
          this.fadeRaf = null;
        }
      };

      this.fadeRaf = requestAnimationFrame(step);
    }

    _updateUI() {
      if (this.vinylDisc) {
        this.vinylDisc.classList.toggle("is-spinning", this.isPlaying && !this.isMuted);
      }
      if (this.iconSoundOn && this.iconSoundOff) {
        this.iconSoundOn.classList.toggle("hidden", this.isMuted);
        this.iconSoundOff.classList.toggle("hidden", !this.isMuted);
      }
      if (this.statusText) {
        if (this.songErrored) {
          this.statusText.textContent = "Song File Pending";
        } else if (!this.hasInteracted && !this.isPlaying) {
          this.statusText.textContent = "Tap to Start Music";
        } else if (this.isMuted) {
          this.statusText.textContent = "Muted";
        } else if (this.isPlaying) {
          this.statusText.textContent = "Playing For You";
        } else {
          this.statusText.textContent = "Paused";
        }
      }
    }

    /**
     * Subtle Web Audio synthesized sound effects — never overpower the main song.
     */
    playSfx(type) {
      if (this.isMuted) return;
      const ctx = this._ensureWebAudio();
      if (!ctx) return;

      const sfxGain = Math.max(0.04, this.targetVolume * 0.14);
      const now = ctx.currentTime;

      if (type === "click") {
        this._tone(ctx, 660, 880, 0.08, sfxGain * 0.45, "sine", now);
      } else if (type === "transition") {
        this._tone(ctx, 392, 587.33, 0.35, sfxGain * 0.55, "sine", now);
        this._tone(ctx, 587.33, 783.99, 0.4, sfxGain * 0.4, "triangle", now + 0.08);
      } else if (type === "unwrap") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this._tone(ctx, freq, freq * 1.03, 0.45, sfxGain * 0.55, "sine", now + i * 0.065);
        });
      } else if (type === "envelope") {
        this._noiseBurst(ctx, 0.24, sfxGain * 0.4, now);
        this._tone(ctx, 440, 554.37, 0.42, sfxGain * 0.4, "sine", now + 0.06);
      } else if (type === "photo") {
        [493.88, 659.25, 987.77].forEach((freq, i) => {
          this._tone(ctx, freq, freq, 0.55, sfxGain * 0.45, "sine", now + i * 0.09);
        });
      } else if (type === "celebrate") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          this._tone(ctx, freq, freq * 1.01, 0.65, sfxGain * 0.65, "triangle", now + i * 0.075);
        });
      }
    }

    _tone(ctx, startFreq, endFreq, duration, volume, wave, startTime) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    _noiseBurst(ctx, duration, volume, startTime) {
      const length = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1800;
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(startTime);
    }
  }

  global.AudioController = AudioController;
})(window);
