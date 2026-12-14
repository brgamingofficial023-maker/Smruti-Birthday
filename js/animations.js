/**
 * StageEngine — Three.js 3D Stage (Particles, 3D Gift Box, 3D Birthday Cake)
 * + 2D Motion Graphics Canvas (Butterflies, Blooming Botanicals, Confetti, Fireworks)
 */
(function (global) {
  "use strict";

  class StageEngine {
    constructor(options) {
      this.onGiftClick = (options && options.onGiftClick) || function () {};
      this.onCakeClick = (options && options.onCakeClick) || function () {};

      this.isMobile = window.innerWidth <= 768;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.activeScene = 1;
      this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

      // 3D state
      this.threeOk = false;
      this.giftOpened = false;
      this.cakeWished = false;
      this.cameraBase = { x: 0, y: 0.4, z: 6.4 };
      this.cameraOffset = { x: 0, y: 0, z: 0 };

      // 2D FX state
      this.fxCanvas = document.getElementById("fx-canvas");
      this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext("2d") : null;
      this.butterflies = [];
      this.blooms = [];
      this.confetti = [];
      this.fireworks = [];
      this.sparks = [];
      this.bloomProgress = 0;
      this.bloomActive = false;

      this._initThree();
      this._initFxOverlay();
      this._bindInteractions();
      this._startLoop();
    }

    _createSoftParticleTexture() {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.32, "rgba(255,244,230,0.75)");
      grad.addColorStop(0.7, "rgba(203,182,255,0.22)");
      grad.addColorStop(1, "rgba(203,182,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      return tex;
    }

    _initThree() {
      const canvas = document.getElementById("webgl-canvas");
      if (!canvas || typeof THREE === "undefined") return;

      try {
        this.renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: !this.isMobile,
          powerPreference: "high-performance",
        });
      } catch (_) {
        return;
      }

      this.threeOk = true;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
      this.camera.position.set(this.cameraBase.x, this.cameraBase.y, this.cameraBase.z);

      // Cinematic Lighting Rig
      const ambient = new THREE.AmbientLight(0xd9c8ff, 0.75);
      this.scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.25);
      keyLight.position.set(3.5, 5.5, 4.5);
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xf4a9cb, 0.85);
      rimLight.position.set(-4.2, 2.2, -3.5);
      this.scene.add(rimLight);

      this.particleTex = this._createSoftParticleTexture();
      this.raycaster = new THREE.Raycaster();
      this.ndc = new THREE.Vector2();

      this._buildAmbientParticles();
      this._buildGiftBox();
      this._buildBirthdayCake();
    }

    _buildAmbientParticles() {
      const count = this.isMobile ? 220 : 480;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const palette = [
        new THREE.Color(0xeadfff),
        new THREE.Color(0xf4a9cb),
        new THREE.Color(0xe7c582),
        new THREE.Color(0xcbb6ff),
      ];

      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 18;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
        const c = palette[i % palette.length];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }

      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));

      const mat = new THREE.PointsMaterial({
        size: this.isMobile ? 0.14 : 0.16,
        map: this.particleTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      this.dustPoints = new THREE.Points(geo, mat);
      this.scene.add(this.dustPoints);
    }

    _createBeamTexture() {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 128;
      const g = c.getContext("2d");
      const grad = g.createLinearGradient(0, 128, 0, 0);
      grad.addColorStop(0, "rgba(255, 232, 185, 0.85)");
      grad.addColorStop(0.5, "rgba(244, 169, 203, 0.35)");
      grad.addColorStop(1, "rgba(203, 182, 255, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 128);
      return new THREE.CanvasTexture(c);
    }

    _buildGiftBox() {
      this.giftGroup = new THREE.Group();
      this.giftGroup.visible = false;
      this.giftGroup.position.set(0, 0.52, 0);
      this.giftGroup.rotation.x = 0.16;

      const velvetPurple = new THREE.MeshStandardMaterial({
        color: 0x3b166e,
        roughness: 0.42,
        metalness: 0.14,
      });
      const satinPink = new THREE.MeshStandardMaterial({
        color: 0xe688b4,
        roughness: 0.28,
        metalness: 0.25,
      });
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xe7c582,
        roughness: 0.22,
        metalness: 0.82,
      });

      // Box Body
      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.32, 1.75), velvetPurple);
      baseMesh.position.y = 0;
      this.giftGroup.add(baseMesh);

      // Vertical Ribbons on Box Base
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.79, 1.33, 0.24), satinPink);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.33, 1.79), satinPink);
      const g1 = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.07, 1.81), goldTrim);
      g1.position.y = -0.64;
      this.giftGroup.add(r1, r2, g1);

      // Soft Contact Shadow Plane
      const shadowMat = new THREE.MeshBasicMaterial({
        map: this.particleTex,
        color: 0x05010c,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.78;
      this.giftGroup.add(shadowPlane);

      // Inner Radiant Light Core (emerges when opened)
      this.giftInnerLight = new THREE.PointLight(0xffe7b8, 0, 7);
      this.giftInnerLight.position.set(0, 0.55, 0);
      this.giftGroup.add(this.giftInnerLight);

      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xf8e5b6,
        transparent: true,
        opacity: 0,
      });
      this.giftGlowOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), orbMat);
      this.giftGlowOrb.position.set(0, 0.45, 0);
      this.giftGroup.add(this.giftGlowOrb);

      const beamMat = new THREE.MeshBasicMaterial({
        map: this._createBeamTexture(),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.giftBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.38, 1.9, 28, 1, true), beamMat);
      this.giftBeam.position.set(0, 1.15, 0);
      this.giftGroup.add(this.giftBeam);

      // Lid Group (animated separately on unwrap)
      this.giftLidGroup = new THREE.Group();
      this.giftLidGroup.position.set(0, 0.72, 0);

      const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 1.9), velvetPurple);
      const lidGold = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.07, 1.94), goldTrim);
      lidGold.position.y = -0.14;
      const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(1.93, 0.36, 0.25), satinPink);
      const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.36, 1.93), satinPink);
      this.giftLidGroup.add(lidMesh, lidGold, lidRib1, lidRib2);

      // Sculpted 3D Bow Loops
      this.giftBowGroup = new THREE.Group();
      this.giftBowGroup.position.y = 0.25;
      const loopGeo = new THREE.TorusGeometry(0.26, 0.065, 14, 28);
      for (let i = 0; i < 4; i++) {
        const loop = new THREE.Mesh(loopGeo, i % 2 === 0 ? satinPink : goldTrim);
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        loop.position.set(Math.cos(angle) * 0.22, 0.08, Math.sin(angle) * 0.22);
        loop.rotation.y = -angle;
        loop.rotation.x = Math.PI / 3;
        this.giftBowGroup.add(loop);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), goldTrim);
      knot.position.y = 0.07;
      this.giftBowGroup.add(knot);

      this.giftLidGroup.add(this.giftBowGroup);
      this.giftGroup.add(this.giftLidGroup);

      // Gift Sparkle Burst Points
      const burstCount = this.isMobile ? 70 : 130;
      const bGeo = new THREE.BufferGeometry();
      const bPos = new Float32Array(burstCount * 3);
      this.giftBurstVel = [];
      for (let i = 0; i < burstCount; i++) {
        bPos[i * 3] = 0;
        bPos[i * 3 + 1] = 0.5;
        bPos[i * 3 + 2] = 0;
        this.giftBurstVel.push({
          vx: (Math.random() - 0.5) * 0.055,
          vy: 0.025 + Math.random() * 0.065,
          vz: (Math.random() - 0.5) * 0.055,
        });
      }
      bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
      this.giftBurstMat = new THREE.PointsMaterial({
        size: 0.22,
        map: this.particleTex,
        color: 0xffe4a8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.giftBurstPoints = new THREE.Points(bGeo, this.giftBurstMat);
      this.giftGroup.add(this.giftBurstPoints);

      this.scene.add(this.giftGroup);
    }

    _buildBirthdayCake() {
      this.cakeGroup = new THREE.Group();
      this.cakeGroup.visible = false;
      this.cakeGroup.position.set(0, 0.62, 0);
      this.cakeGroup.rotation.x = 0.12;

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe7c582,
        roughness: 0.22,
        metalness: 0.85,
      });
      const plumVelvet = new THREE.MeshStandardMaterial({
        color: 0x451a78,
        roughness: 0.52,
        metalness: 0.1,
      });
      const creamIvory = new THREE.MeshStandardMaterial({
        color: 0xfaf0e6,
        roughness: 0.4,
        metalness: 0.06,
      });
      const blushFrost = new THREE.MeshStandardMaterial({
        color: 0xf4a9cb,
        roughness: 0.34,
        metalness: 0.12,
      });

      // Gold Cake Stand
      const standPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.48, 0.1, 40), goldMat);
      standPlate.position.y = -0.62;
      const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.5, 24), goldMat);
      standStem.position.y = -0.9;
      const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.1, 32), goldMat);
      standBase.position.y = -1.16;
      this.cakeGroup.add(standPlate, standStem, standBase);

      // Bottom Tier (Deep Plum Velvet)
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.28, 0.68, 42), plumVelvet);
      tier1.position.y = -0.23;
      const tier1Rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.055, 14, 48), blushFrost);
      tier1Rim.rotation.x = Math.PI / 2;
      tier1Rim.position.y = 0.11;
      this.cakeGroup.add(tier1, tier1Rim);

      // Pearl piping around bottom tier
      const pearlGeo = new THREE.SphereGeometry(0.052, 12, 12);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const p = new THREE.Mesh(pearlGeo, goldMat);
        p.position.set(Math.cos(a) * 1.28, -0.54, Math.sin(a) * 1.28);
        this.cakeGroup.add(p);
      }

      // Top Tier (Warm Cream Ivory)
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.86, 0.56, 40), creamIvory);
      tier2.position.y = 0.39;
      const tier2Top = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 40), blushFrost);
      tier2Top.position.y = 0.66;
      this.cakeGroup.add(tier2, tier2Top);

      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), goldMat);
        p.position.set(Math.cos(a) * 0.86, 0.13, Math.sin(a) * 0.86);
        this.cakeGroup.add(p);
      }

      // 5 Sculpted Candles with Animated Flames
      this.candles = [];
      const candleGeo = new THREE.CylinderGeometry(0.04, 0.042, 0.42, 16);
      const flameGeo = new THREE.ConeGeometry(0.055, 0.16, 14);
      const candleMat = new THREE.MeshStandardMaterial({
        color: 0xfbe5c8,
        roughness: 0.3,
        metalness: 0.15,
      });

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const radius = i === 0 ? 0 : 0.46;
        const cx = i === 0 ? 0 : Math.cos(angle) * radius;
        const cz = i === 0 ? 0 : Math.sin(angle) * radius;

        const candle = new THREE.Mesh(candleGeo, candleMat);
        candle.position.set(cx, 0.89, cz);
        this.cakeGroup.add(candle);

        const flameMat = new THREE.MeshBasicMaterial({
          color: 0xffd175,
          transparent: true,
          opacity: 0.96,
        });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(cx, 1.19, cz);
        this.cakeGroup.add(flame);

        const glowSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.particleTex,
            color: 0xffb35c,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        glowSprite.scale.set(0.55, 0.55, 1);
        glowSprite.position.set(cx, 1.19, cz);
        this.cakeGroup.add(glowSprite);

        this.candles.push({
          flame,
          glowSprite,
          phase: Math.random() * Math.PI * 2,
          baseY: 1.19,
        });
      }

      this.cakeCandleLight = new THREE.PointLight(0xffb86c, 1.6, 8);
      this.cakeCandleLight.position.set(0, 1.45, 0.25);
      this.cakeGroup.add(this.cakeCandleLight);

      this.scene.add(this.cakeGroup);
    }

    _initFxOverlay() {
      if (!this.fxCanvas) return;
      this.fxCanvas.width = window.innerWidth;
      this.fxCanvas.height = window.innerHeight;

      const butterflyCount = this.isMobile ? 4 : 6;
      for (let i = 0; i < butterflyCount; i++) {
        this.butterflies.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight * 0.75 + 40,
          vx: (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45),
          vy: (Math.random() - 0.5) * 0.3,
          size: (this.isMobile ? 7 : 9) + Math.random() * 4,
          phase: Math.random() * Math.PI * 2,
          hue: i % 2 === 0 ? "rgba(203, 182, 255, 0.85)" : "rgba(248, 229, 182, 0.85)",
        });
      }

      // Blooming Botanical Garden Stems (Pinterest Finale Signature)
      this._rebuildBlooms();
    }

    _rebuildBlooms() {
      this.blooms = [];
      const w = window.innerWidth;
      const count = this.isMobile ? 9 : 16;
      const colors = ["#f4a9cb", "#cbb6ff", "#e7c582", "#f6d0e0", "#d7c3ff"];
      for (let i = 0; i < count; i++) {
        const ratio = (i + 0.5) / count;
        this.blooms.push({
          x: ratio * w + (Math.random() - 0.5) * (w / count) * 0.45,
          height: (this.isMobile ? 75 : 110) + Math.random() * (this.isMobile ? 65 : 95),
          curve: (Math.random() - 0.5) * 26,
          petalColor: colors[i % colors.length],
          petalRadius: (this.isMobile ? 10 : 14) + Math.random() * 7,
          delay: (i % 5) * 0.09,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    }

    _bindInteractions() {
      const onPointerMove = (clientX, clientY) => {
        this.pointer.targetX = (clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        this.pointer.targetY = -(clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      };

      window.addEventListener(
        "mousemove",
        (e) => onPointerMove(e.clientX, e.clientY),
        { passive: true }
      );
      window.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches && e.touches[0]) {
            onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );

      // Direct click on 3D objects via Raycaster
      const webglCanvas = document.getElementById("webgl-canvas");
      if (webglCanvas) {
        webglCanvas.addEventListener("click", (e) => {
          if (!this.threeOk || !this.raycaster || !this.camera) return;
          const rect = webglCanvas.getBoundingClientRect();
          this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.raycaster.setFromCamera(this.ndc, this.camera);

          if (this.activeScene === 2 && this.giftGroup && this.giftGroup.visible) {
            const hits = this.raycaster.intersectObject(this.giftGroup, true);
            if (hits.length > 0) this.onGiftClick();
          } else if (this.activeScene === 6 && this.cakeGroup && this.cakeGroup.visible) {
            const hits = this.raycaster.intersectObject(this.cakeGroup, true);
            if (hits.length > 0) this.onCakeClick();
          }
        });
      }

      window.addEventListener("resize", () => this.handleResize());
    }

    handleResize() {
      this.isMobile = window.innerWidth <= 768;
      if (this.threeOk && this.renderer && this.camera) {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      }
      if (this.fxCanvas) {
        this.fxCanvas.width = window.innerWidth;
        this.fxCanvas.height = window.innerHeight;
        this._rebuildBlooms();
      }
    }

    setScene(sceneNum) {
      this.activeScene = sceneNum;
      if (this.threeOk) {
        if (this.giftGroup) {
          this.giftGroup.visible = sceneNum === 2;
        }
        if (this.cakeGroup) {
          this.cakeGroup.visible = sceneNum === 6;
        }

        // Smooth camera push/pull across narrative arc
        const camTargets = {
          1: { x: 0, y: 0.2, z: 6.4 },
          2: { x: 0, y: this.isMobile ? 0.48 : 0.58, z: this.isMobile ? 7.6 : 6.7 },
          3: { x: 0, y: 0.1, z: 5.2 },
          4: { x: 0, y: 0.2, z: 5.8 },
          5: { x: 0, y: 0.1, z: 6.2 },
          6: { x: 0, y: this.isMobile ? 0.5 : 0.6, z: this.isMobile ? 7.4 : 6.4 },
          7: { x: 0, y: 0.3, z: 6.6 },
          8: { x: 0, y: 0.4, z: 7.4 },
        };
        const target = camTargets[sceneNum] || camTargets[1];
        if (typeof gsap !== "undefined") {
          gsap.to(this.cameraBase, {
            x: target.x,
            y: target.y,
            z: target.z,
            duration: 1.25,
            ease: "power2.out",
          });
        } else {
          Object.assign(this.cameraBase, target);
        }

        if (sceneNum === 2 && this.giftGroup) {
          const s = this.isMobile ? 0.82 : 1.0;
          this.giftGroup.scale.set(0.6, 0.6, 0.6);
          if (typeof gsap !== "undefined") {
            gsap.to(this.giftGroup.scale, { x: s, y: s, z: s, duration: 0.9, ease: "back.out(1.4)" });
          } else {
            this.giftGroup.scale.set(s, s, s);
          }
        }

        if (sceneNum === 6 && this.cakeGroup) {
          const s = this.isMobile ? 0.8 : 1.0;
          this.cakeGroup.scale.set(0.65, 0.65, 0.65);
          if (typeof gsap !== "undefined") {
            gsap.to(this.cakeGroup.scale, { x: s, y: s, z: s, duration: 1.0, ease: "back.out(1.3)" });
          } else {
            this.cakeGroup.scale.set(s, s, s);
          }
        }
      }

      if (sceneNum !== 6) {
        this.confetti = [];
        this.fireworks = [];
      }

      // Botanical garden bloom appears gracefully on Scene 07 & Scene 08
      if (sceneNum === 7 || sceneNum === 8) {
        this.bloomActive = true;
        if (typeof gsap !== "undefined") {
          gsap.to(this, { bloomProgress: 1, duration: 2.2, ease: "power2.out" });
        } else {
          this.bloomProgress = 1;
        }
      } else {
        this.bloomActive = false;
        this.bloomProgress = 0;
      }
    }

    burstParticles(originX, originY, count, palette) {
      const colors = palette || ["#e7c582", "#f4a9cb", "#cbb6ff", "#fcf8f5"];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 5.2;
        this.sparks.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          size: 2 + Math.random() * 3.5,
          alpha: 1,
          decay: 0.014 + Math.random() * 0.015,
          color: colors[i % colors.length],
        });
      }
    }

    unwrapGift() {
      if (this.giftOpened) return;
      this.giftOpened = true;

      if (this.threeOk && this.giftLidGroup && typeof gsap !== "undefined") {
        // Untie / lift bow
        gsap.to(this.giftBowGroup.scale, { x: 1.18, y: 1.18, z: 1.18, duration: 0.3, yoyo: true, repeat: 1 });
        // Lid lifts and tilts open gracefully inside viewport
        gsap.to(this.giftLidGroup.position, { y: 1.15, z: -0.5, duration: 1.0, ease: "power3.out" });
        gsap.to(this.giftLidGroup.rotation, { x: -0.68, y: 0.2, duration: 1.0, ease: "power3.out" });
        // Radiant inner light & volumetric beam emerge
        gsap.to(this.giftInnerLight, { intensity: 2.6, duration: 0.9, ease: "power2.out" });
        gsap.to(this.giftGlowOrb.material, { opacity: 0.58, duration: 0.8 });
        gsap.to(this.giftGlowOrb.position, { y: 0.82, duration: 1.05, ease: "power2.out" });
        gsap.to(this.giftBeam.material, { opacity: 0.36, duration: 1.0 });
        // 3D particle burst
        gsap.to(this.giftBurstMat, { opacity: 1, duration: 0.25 });
        gsap.to(this.giftBurstMat, { opacity: 0, duration: 1.4, delay: 0.8 });
        // Camera moves slightly closer while keeping whole box + lid + bow framed
        gsap.to(this.cameraBase, { z: this.isMobile ? 7.2 : 6.4, y: 0.72, duration: 1.2, ease: "power2.out" });
      }

      this.burstParticles(window.innerWidth * 0.5, window.innerHeight * 0.42, this.isMobile ? 36 : 70);
    }

    resetGift() {
      this.giftOpened = false;
      if (!this.threeOk || !this.giftLidGroup) return;
      this.giftLidGroup.position.set(0, 0.72, 0);
      this.giftLidGroup.rotation.set(0, 0, 0);
      this.giftBowGroup.scale.set(1, 1, 1);
      this.giftInnerLight.intensity = 0;
      this.giftGlowOrb.material.opacity = 0;
      this.giftGlowOrb.position.set(0, 0.45, 0);
      this.giftBeam.material.opacity = 0;
      this.giftBurstMat.opacity = 0;
      const posAttr = this.giftBurstPoints.geometry.getAttribute("position");
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setXYZ(i, 0, 0.5, 0);
      }
      posAttr.needsUpdate = true;
    }

    makeWishCelebration() {
      if (this.cakeWished) return;
      this.cakeWished = true;

      if (this.threeOk && typeof gsap !== "undefined") {
        // Candles glow brightly & blow gently into wish stars
        this.candles.forEach((c, idx) => {
          gsap.to(c.flame.scale, {
            x: 1.6,
            y: 1.9,
            z: 1.6,
            duration: 0.25,
            delay: idx * 0.05,
            onComplete: () => {
              gsap.to(c.flame.scale, { x: 0.15, y: 0.15, z: 0.15, duration: 0.55 });
              gsap.to(c.flame.material, { opacity: 0.15, duration: 0.55 });
              gsap.to(c.glowSprite.material, { opacity: 0.25, duration: 0.6 });
            },
          });
        });

        // Camera pulls back to celebrate
        gsap.to(this.cameraBase, {
          z: this.isMobile ? 8.1 : 6.9,
          y: 1.05,
          duration: 1.4,
          ease: "power2.out",
        });
      }

      this.launchConfetti(this.isMobile ? 75 : 140);
      this.launchFireworksShow();
    }

    resetCake() {
      this.cakeWished = false;
      if (!this.threeOk) return;
      this.candles.forEach((c) => {
        c.flame.scale.set(1, 1, 1);
        c.flame.material.opacity = 0.96;
        c.glowSprite.material.opacity = 0.72;
      });
    }

    launchConfetti(count) {
      const colors = ["#e7c582", "#f4a9cb", "#cbb6ff", "#fcf8f5", "#d982c6"];
      for (let i = 0; i < count; i++) {
        this.confetti.push({
          x: window.innerWidth * (0.2 + Math.random() * 0.6),
          y: window.innerHeight * 0.35 + (Math.random() - 0.5) * 80,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 8,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          color: colors[i % colors.length],
          alpha: 1,
        });
      }
    }

    launchFireworksShow() {
      const bursts = this.isMobile ? 4 : 6;
      for (let i = 0; i < bursts; i++) {
        setTimeout(() => {
          if (this.activeScene !== 6) return;
          this._spawnFirework(
            window.innerWidth * (0.18 + Math.random() * 0.64),
            window.innerHeight * (0.16 + Math.random() * 0.28)
          );
        }, i * 420);
      }
    }

    _spawnFirework(cx, cy) {
      const colors = ["#f8e5b6", "#f4a9cb", "#cbb6ff", "#ffffff"];
      const baseColor = colors[Math.floor(Math.random() * colors.length)];
      const count = this.isMobile ? 34 : 54;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.15;
        const speed = 1.6 + Math.random() * 4.2;
        this.fireworks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          radius: 1.8 + Math.random() * 2,
          color: baseColor,
        });
      }
    }

    _startLoop() {
      let lastTime = performance.now();

      const tick = (now) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const t = now * 0.001;

        this.pointer.x += (this.pointer.targetX - this.pointer.x) * 0.06;
        this.pointer.y += (this.pointer.targetY - this.pointer.y) * 0.06;

        this._updateThree(t, dt);
        this._updateFxCanvas(t);

        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    }

    _updateThree(t, dt) {
      if (!this.threeOk) return;

      // Subtle cinematic camera breathing + pointer parallax
      const swayX = this.reducedMotion ? 0 : this.pointer.x * 0.28;
      const swayY = this.reducedMotion ? 0 : this.pointer.y * 0.18;
      this.camera.position.set(
        this.cameraBase.x + swayX,
        this.cameraBase.y + swayY,
        this.cameraBase.z
      );
      this.camera.lookAt(0, this.activeScene === 2 || this.activeScene === 6 ? 0.35 : 0.1, 0);

      if (this.dustPoints && !this.reducedMotion) {
        this.dustPoints.rotation.y = t * 0.025;
        this.dustPoints.rotation.x = Math.sin(t * 0.15) * 0.04;
      }

      if (this.giftGroup && this.giftGroup.visible) {
        if (!this.reducedMotion) {
          this.giftGroup.rotation.y = Math.sin(t * 0.55) * 0.28 + this.pointer.x * 0.18;
          this.giftGroup.position.y = 0.52 + Math.sin(t * 1.4) * 0.05;
        }
        if (this.giftOpened && this.giftBurstMat.opacity > 0.01) {
          const posAttr = this.giftBurstPoints.geometry.getAttribute("position");
          for (let i = 0; i < posAttr.count; i++) {
            const v = this.giftBurstVel[i];
            posAttr.setXYZ(
              i,
              posAttr.getX(i) + v.vx * (dt * 60),
              posAttr.getY(i) + v.vy * (dt * 60),
              posAttr.getZ(i) + v.vz * (dt * 60)
            );
          }
          posAttr.needsUpdate = true;
        }
      }

      if (this.cakeGroup && this.cakeGroup.visible) {
        if (!this.reducedMotion) {
          this.cakeGroup.rotation.y = Math.sin(t * 0.35) * 0.22 + this.pointer.x * 0.16;
        }
        this.candles.forEach((c) => {
          if (!this.cakeWished) {
            const flicker = 0.9 + Math.sin(t * 14 + c.phase) * 0.14 + Math.cos(t * 23 + c.phase) * 0.08;
            c.flame.scale.set(flicker, 0.95 + Math.sin(t * 11 + c.phase) * 0.18, flicker);
            c.glowSprite.material.opacity = 0.62 + Math.sin(t * 12 + c.phase) * 0.14;
          }
        });
        this.cakeCandleLight.intensity = this.cakeWished ? 0.55 : 1.55 + Math.sin(t * 10) * 0.2;
      }

      this.renderer.render(this.scene, this.camera);
    }

    _updateFxCanvas(t) {
      if (!this.fxCtx || !this.fxCanvas) return;
      const ctx = this.fxCtx;
      const w = this.fxCanvas.width;
      const h = this.fxCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Fluttering Butterflies (Pinterest Reference Motif on Scenes 1, 3, 8)
      if (!this.reducedMotion && (this.activeScene === 1 || this.activeScene === 3 || this.activeScene === 8)) {
        this.butterflies.forEach((b, i) => {
          b.x += b.vx;
          b.y += Math.sin(t * 1.6 + b.phase) * 0.45 + b.vy * 0.25;
          if (b.x > w + 40) b.x = -40;
          if (b.x < -40) b.x = w + 40;
          if (b.y > h * 0.85) b.y = h * 0.2;
          if (b.y < 30) b.y = h * 0.7;

          const flap = 0.35 + Math.abs(Math.sin(t * 8.5 + b.phase)) * 0.75;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.vx > 0 ? 0.22 : -0.22);
          ctx.fillStyle = b.hue;
          ctx.globalAlpha = this.activeScene === 8 ? 0.65 : 0.48;

          // Left & Right Wings
          for (const dir of [-1, 1]) {
            ctx.save();
            ctx.scale(dir * flap, 1);
            ctx.beginPath();
            ctx.ellipse(b.size * 0.55, -b.size * 0.25, b.size * 0.62, b.size * 0.42, -0.35, 0, Math.PI * 2);
            ctx.ellipse(b.size * 0.38, b.size * 0.35, b.size * 0.42, b.size * 0.3, 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        });
      }

      // 2. Blooming Botanical Flower Stems (Pinterest Finale Garden Motif on Scenes 7 & 8)
      if (this.bloomActive && this.bloomProgress > 0.01) {
        this.blooms.forEach((fl) => {
          const localP = Math.max(0, Math.min(1, (this.bloomProgress - fl.delay) / 0.7));
          if (localP <= 0) return;

          const eased = 1 - Math.pow(1 - localP, 3);
          const sway = this.reducedMotion ? 0 : Math.sin(t * 1.4 + fl.swayPhase) * 6 * eased;
          const tipX = fl.x + fl.curve * eased + sway;
          const tipY = h - fl.height * eased;

          ctx.save();
          ctx.strokeStyle = "rgba(155, 198, 152, 0.62)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fl.x, h);
          ctx.quadraticCurveTo(fl.x + fl.curve * 0.45, h - fl.height * 0.5 * eased, tipX, tipY);
          ctx.stroke();

          // Petals bloom near tip
          if (localP > 0.45) {
            const bloomScale = Math.min(1, (localP - 0.45) / 0.55);
            const r = fl.petalRadius * bloomScale;
            ctx.translate(tipX, tipY);
            ctx.globalAlpha = 0.78 * bloomScale;
            ctx.fillStyle = fl.petalColor;
            for (let p = 0; p < 5; p++) {
              ctx.save();
              ctx.rotate((p / 5) * Math.PI * 2 + sway * 0.01);
              ctx.beginPath();
              ctx.ellipse(0, -r * 0.58, r * 0.38, r * 0.64, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.fillStyle = "#faebc6";
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      }

      // 3. Burst Sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.08;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Celebration Confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.22;
        c.vx *= 0.99;
        c.rot += c.vRot;
        if (c.y > h + 30) {
          this.confetti.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      // 5. Night Fireworks
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const f = this.fireworks[i];
        f.x += f.vx;
        f.y += f.vy;
        f.vy += 0.045;
        f.vx *= 0.98;
        f.alpha -= 0.015;
        if (f.alpha <= 0) {
          this.fireworks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  global.StageEngine = StageEngine;
})(window);
