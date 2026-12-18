import { useEffect, useRef } from 'react';
import bulbOffSrc from '../assets/off.png';
import bulbOnSrc from '../assets/on.png';
import { INITIATIVE_COPY } from '../data/scientContent';
import BentoPillars from './BentoPillars';
import ShatterTitle from './ShatterTitle';
import VisionMissionBeat from './VisionMissionBeat';

const TOTAL_FRAMES = 120;
const frameUrl = (index) => `/frames/frame-${String(index + 1).padStart(3, '0')}.jpg`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const range = (p, start, end) => clamp((p - start) / (end - start), 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function getBeatEnvelope(p, inStart, inEnd, outStart, outEnd) {
  if (p <= inStart || p >= outEnd) return { opacity: 0, enter: 0, exit: 1 };
  if (p < inEnd) {
    const t = easeOutCubic(range(p, inStart, inEnd));
    return { opacity: t, enter: t, exit: 0 };
  }
  if (p > outStart) {
    const t = easeInOutCubic(range(p, outStart, outEnd));
    return { opacity: 1 - t, enter: 1, exit: t };
  }
  return { opacity: 1, enter: 1, exit: 0 };
}

export default function ScrollytellingStage({ stageRef }) {
  const internalStageRef = useRef(null);
  const trackRef = stageRef || internalStageRef;
  const canvasRef = useRef(null);
  const glowRef = useRef(null);

  const heroWrapRef = useRef(null);
  const shatterCanvasRef = useRef(null);
  const scrollCueRef = useRef(null);

  const vmContainerRef = useRef(null);
  const visionCardRef = useRef(null);
  const missionCardRef = useRef(null);

  const initiativeWrapRef = useRef(null);
  const initiativeLeftRef = useRef(null);
  const initiativeRightRef = useRef(null);

  const bentoContainerRef = useRef(null);
  const bentoCardRefs = useRef([]);

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cancelled = false;
    let rafId = 0;
    let cw = 0;
    let ch = 0;
    let dpr = 1;

    let targetP = 0;
    let currentP = 0;
    let lastRenderedP = -1;
    let needsRedraw = true;

    function getScrollProgress() {
      const rect = track.getBoundingClientRect();
      const maxScroll = track.offsetHeight - window.innerHeight;
      if (maxScroll <= 0) return 0;
      return clamp(-rect.top / maxScroll, 0, 1);
    }

    function scheduleTick() {
      if (!rafId && !cancelled) {
        rafId = requestAnimationFrame(tick);
      }
    }

    const frames = new Array(TOTAL_FRAMES).fill(null);
    const loadedFlags = new Array(TOTAL_FRAMES).fill(false);
    let offImg = null;
    let onImg = null;
    let offReady = false;
    let onReady = false;

    const loadImage = (src, onLoad) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) {
          onLoad(img);
          needsRedraw = true;
          scheduleTick();
        }
      };
      img.src = src;
      return img;
    };

    offImg = loadImage(bulbOffSrc, () => {
      offReady = true;
    });
    onImg = loadImage(bulbOnSrc, () => {
      onReady = true;
    });

    // Progressive preload: keyframe stride first, then remaining frames in small batches
    const loadFrame = (idx) =>
      new Promise((resolve) => {
        if (loadedFlags[idx] || cancelled) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (!cancelled) {
            frames[idx] = img;
            loadedFlags[idx] = true;
            needsRedraw = true;
            scheduleTick();
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = frameUrl(idx);
      });

    (async () => {
      // Load frame 0, 60, 120 immediately, then stride-4 keyframes, then all remaining
      await Promise.all([loadFrame(0), loadFrame(59), loadFrame(119)]);
      const strideIndices = [];
      const restIndices = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (i === 0 || i === 59 || i === 119) continue;
        if (i % 4 === 0) strideIndices.push(i);
        else restIndices.push(i);
      }
      for (let i = 0; i < strideIndices.length && !cancelled; i += 6) {
        await Promise.all(strideIndices.slice(i, i + 6).map(loadFrame));
      }
      for (let i = 0; i < restIndices.length && !cancelled; i += 8) {
        await Promise.all(restIndices.slice(i, i + 8).map(loadFrame));
      }
    })();

    function findNearestFrame(targetIdx) {
      if (loadedFlags[targetIdx]) return frames[targetIdx];
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        if (targetIdx - d >= 0 && loadedFlags[targetIdx - d]) return frames[targetIdx - d];
        if (targetIdx + d < TOTAL_FRAMES && loadedFlags[targetIdx + d]) return frames[targetIdx + d];
      }
      return onReady ? onImg : offReady ? offImg : null;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }

    function drawContained(img, alpha, scaleBoost) {
      if (!img || alpha <= 0.002) return;
      const iw = img.naturalWidth || 1920;
      const ih = img.naturalHeight || 1080;
      const baseFit = Math.min((cw * 0.96) / iw, (ch * 0.9) / ih);
      const scale = baseFit * scaleBoost;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, dw, dh);

      // Soft edge feather so JPEG blacks melt 100% seamlessly into #000
      const cx = cw / 2;
      const cy = ch / 2;
      const rInner = Math.min(dw, dh) * 0.44;
      const rOuter = Math.max(dw, dh) * 0.6;
      const vignette = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(0.75, 'rgba(0,0,0,0.35)');
      vignette.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    function mapProgressToVisuals(p) {
      // Scale boost: majestic upright hero at start & end, full panoramic fit when exploded
      const heroBoost = cw < 768 ? 1.28 : 1.08;
      let scaleBoost = 1;
      if (p < 0.14) {
        scaleBoost = heroBoost - (heroBoost - 1) * easeInOutCubic(range(p, 0.02, 0.14));
      } else if (p > 0.88) {
        scaleBoost = 1 + (heroBoost - 1) * easeInOutCubic(range(p, 0.88, 0.98));
      }

      // Compute frame index & unlit/lit hero crossfades
      if (p <= 0.055) {
        const ignite = easeInOutCubic(range(p, 0.012, 0.055));
        const frameIdx = Math.round(range(p, 0.03, 0.055) * 6);
        return {
          baseImg: offReady ? offImg : findNearestFrame(0),
          overlayImg: findNearestFrame(frameIdx),
          overlayAlpha: ignite,
          scaleBoost,
          glowStrength: 0.18 + ignite * 0.35,
        };
      }

      if (p < 0.85) {
        let frameFloat = 0;
        if (p < 0.30) {
          // 0.055..0.30 -> frames 6..66 (rotation & subtle separation)
          frameFloat = 6 + range(p, 0.055, 0.30) * 60;
        } else if (p < 0.55) {
          // 0.30..0.55 -> frames 66..98 (components spread apart)
          frameFloat = 66 + range(p, 0.30, 0.55) * 32;
        } else {
          // 0.55..0.67 -> frames 98..119 (peak exploded technical diagram), hold 0.67..0.85
          frameFloat = 98 + easeOutCubic(range(p, 0.55, 0.67)) * 21;
        }
        const idx = clamp(Math.round(frameFloat), 0, TOTAL_FRAMES - 1);
        return {
          baseImg: findNearestFrame(idx),
          overlayImg: null,
          overlayAlpha: 0,
          scaleBoost,
          glowStrength: 0.42 + range(p, 0.3, 0.72) * 0.25,
        };
      }

      // 0.85..1.00: Reassembly (frames 119 -> 0) and lock into lit onImg
      if (p < 0.965) {
        const rev = easeInOutCubic(range(p, 0.85, 0.965));
        const idx = clamp(Math.round((1 - rev) * 119), 0, TOTAL_FRAMES - 1);
        return {
          baseImg: findNearestFrame(idx),
          overlayImg: null,
          overlayAlpha: 0,
          scaleBoost,
          glowStrength: 0.5 + rev * 0.38,
        };
      }

      const lockMix = easeOutCubic(range(p, 0.965, 0.995));
      return {
        baseImg: findNearestFrame(0),
        overlayImg: onReady ? onImg : findNearestFrame(0),
        overlayAlpha: lockMix,
        scaleBoost,
        glowStrength: 0.88 + lockMix * 0.12,
      };
    }

    function renderCanvas(p) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cw, ch);

      const { baseImg, overlayImg, overlayAlpha, scaleBoost, glowStrength } =
        mapProgressToVisuals(p);

      drawContained(baseImg, 1, scaleBoost);
      if (overlayImg && overlayAlpha > 0.005) {
        drawContained(overlayImg, overlayAlpha, scaleBoost);
      }

      if (glowRef.current) {
        glowRef.current.style.opacity = glowStrength.toFixed(3);
      }
    }

    function updateOverlays(p) {
      // Beat 0: Hero ShatterTitle & subtitle (0% -> 9.5%)
      const heroOut = easeInOutCubic(range(p, 0.025, 0.092));
      const heroOpacity = 1 - heroOut;
      const heroY = -heroOut * 34;
      if (heroWrapRef.current) {
        heroWrapRef.current.style.opacity = heroOpacity.toFixed(3);
        heroWrapRef.current.style.transform = `translate3d(0, ${heroY.toFixed(1)}px, 0)`;
        heroWrapRef.current.style.pointerEvents = heroOpacity > 0.2 ? 'auto' : 'none';
      }
      if (shatterCanvasRef.current) {
        shatterCanvasRef.current.style.opacity = heroOpacity.toFixed(3);
        shatterCanvasRef.current.dataset.active = heroOpacity > 0.2 ? '1' : '0';
      }
      if (scrollCueRef.current) {
        const cueOpacity = 1 - easeOutCubic(range(p, 0.006, 0.045));
        scrollCueRef.current.style.opacity = cueOpacity.toFixed(3);
      }

      // Beat 1: Vision & Mission (9% -> 31%)
      const vm = getBeatEnvelope(p, 0.085, 0.155, 0.255, 0.31);
      if (vmContainerRef.current) {
        vmContainerRef.current.style.opacity = vm.opacity.toFixed(3);
        vmContainerRef.current.style.pointerEvents = vm.opacity > 0.25 ? 'auto' : 'none';
        vmContainerRef.current.style.visibility = vm.opacity > 0.005 ? 'visible' : 'hidden';
      }
      if (visionCardRef.current && missionCardRef.current) {
        const offsetIn = (1 - vm.enter) * 84;
        const offsetOut = vm.exit * 56;
        const leftX = -(offsetIn + offsetOut);
        const rightX = offsetIn + offsetOut;
        visionCardRef.current.style.transform = `translate3d(${leftX.toFixed(1)}px, 0, 0)`;
        missionCardRef.current.style.transform = `translate3d(${rightX.toFixed(1)}px, 0, 0)`;
      }

      // Beat 2: Initiative (30% -> 56%)
      const initEnv = getBeatEnvelope(p, 0.295, 0.365, 0.495, 0.555);
      if (initiativeWrapRef.current) {
        initiativeWrapRef.current.style.opacity = initEnv.opacity.toFixed(3);
        initiativeWrapRef.current.style.pointerEvents = initEnv.opacity > 0.25 ? 'auto' : 'none';
        initiativeWrapRef.current.style.visibility = initEnv.opacity > 0.005 ? 'visible' : 'hidden';
      }
      if (initiativeLeftRef.current && initiativeRightRef.current) {
        const leftShift = -(1 - initEnv.enter) * 64 - initEnv.exit * 44;
        const rightShift = (1 - initEnv.enter) * 48 + initEnv.exit * 36;
        initiativeLeftRef.current.style.transform = `translate3d(${leftShift.toFixed(1)}px, 0, 0)`;
        initiativeRightRef.current.style.transform = `translate3d(${rightShift.toFixed(1)}px, 0, 0)`;
      }

      // Beat 3: Six Bento Blocks (55% -> 89%)
      const bentoGlobalOut = easeInOutCubic(range(p, 0.835, 0.895));
      const bentoVisible = p > 0.545 && p < 0.90;
      if (bentoContainerRef.current) {
        bentoContainerRef.current.style.visibility = bentoVisible ? 'visible' : 'hidden';
        bentoContainerRef.current.style.pointerEvents =
          p > 0.57 && p < 0.86 ? 'auto' : 'none';
      }
      bentoCardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const staggerStart = 0.555 + idx * 0.024;
        const staggerEnd = staggerStart + 0.055;
        const enter = easeOutCubic(range(p, staggerStart, staggerEnd));
        const opacity = enter * (1 - bentoGlobalOut);
        const y = (1 - enter) * 26 - bentoGlobalOut * 14;
        const s = 0.96 + enter * 0.04;
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      });
    }

    targetP = getScrollProgress();
    currentP = targetP;

    function tick() {
      if (cancelled) return;
      rafId = 0;
      targetP = getScrollProgress();
      const diff = targetP - currentP;
      if (reduceMotion || Math.abs(diff) < 0.00035) {
        currentP = targetP;
      } else {
        currentP += diff * 0.14;
      }

      if (needsRedraw || Math.abs(currentP - lastRenderedP) > 0.00018) {
        renderCanvas(currentP);
        updateOverlays(currentP);
        lastRenderedP = currentP;
        needsRedraw = false;
      }

      if (Math.abs(targetP - currentP) > 0.00035) {
        rafId = requestAnimationFrame(tick);
      }
    }

    const onScroll = () => scheduleTick();
    const onResize = () => {
      resize();
      needsRedraw = true;
      scheduleTick();
    };

    resize();
    renderCanvas(currentP);
    updateOverlays(currentP);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [trackRef]);

  return (
    <div ref={trackRef} id="home" className="scrolly-track">
      <div className="scrolly-sticky">
        <div ref={glowRef} className="bulb-ambient-glow" aria-hidden="true" />
        <canvas ref={canvasRef} className="sequence-canvas" aria-hidden="true" />
        <div className="canvas-subtle-grid" aria-hidden="true" />

        {/* Beat 0: Hero Lockup */}
        <div className="hero-overlay">
          <div ref={heroWrapRef} className="hero-title-wrap">
            <ShatterTitle
              text="SCIEnT"
              className="shatter-title"
              canvasRefProp={shatterCanvasRef}
            />
            <p className="hero-subtitle">
              Student Centre for Innovation in Engineering and Technology
            </p>
          </div>

          <div ref={scrollCueRef} className="scroll-cue" aria-hidden="true">
            <span className="hero-meta">NIT TRICHY · OPEN 24/7</span>
            <span className="scroll-cue-label">Scroll to disassemble</span>
            <span className="scroll-cue-line" />
          </div>
        </div>

        {/* Beat 1: Our Vision & Our Mission */}
        <VisionMissionBeat
          containerRef={vmContainerRef}
          visionRef={visionCardRef}
          missionRef={missionCardRef}
        />

        {/* Beat 2: Initiative */}
        <section
          ref={initiativeWrapRef}
          id="initiative"
          className="beat-layer beat-initiative"
          aria-label="Initiative of the 1990 Batch of NIT Trichy"
        >
          <div className="initiative-grid">
            <div ref={initiativeLeftRef} className="initiative-left">
              <span className="initiative-vertical">{INITIATIVE_COPY.eyebrow}</span>
              <h2 className="initiative-headline">{INITIATIVE_COPY.headline}</h2>
            </div>

            <div ref={initiativeRightRef} className="initiative-right">
              {INITIATIVE_COPY.paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        </section>

        {/* Beat 3: Six Bento Blocks */}
        <BentoPillars containerRef={bentoContainerRef} cardRefs={bentoCardRefs} />
      </div>
    </div>
  );
}
