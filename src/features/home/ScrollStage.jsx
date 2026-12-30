import { useLayoutEffect, useRef, useState } from 'react';
import { INITIATIVE_COPY } from './content';
import Pillars from './Pillars';
import ShatterTitle from './ShatterTitle';
import VisionMission from './VisionMission';
import { storyAt } from './timeline';
import bulbStill from './bulb/bulb-still.jpg';
import bulbOff from './bulb/bulb-off.jpg';

const SETTLED = 0.0002;

const show = (el, opacity) => {
  el.style.opacity = opacity.toFixed(3);
  el.style.visibility = opacity > 0.005 ? 'visible' : 'hidden';
  el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
};
const shift = (el, x, y = 0, scale = 1) => {
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
};

// Tall sticky section: scrolling through it lights the 3D bulb, takes it apart
// and brings each block of text in and out.
export default function ScrollStage() {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const heroRef = useRef(null);
  const titleCanvasRef = useRef(null);
  const titleSyncRef = useRef(null);
  const vmRef = useRef(null);
  const visionRef = useRef(null);
  const missionRef = useRef(null);
  const initiativeRef = useRef(null);
  const initiativeLeftRef = useRef(null);
  const initiativeRightRef = useRef(null);
  const pillarsRef = useRef(null);
  const pillarRefs = useRef([]);
  // loading: picture of the unlit bulb; ready: live 3D; failed: picture of the lit bulb
  const [bulbState, setBulbState] = useState('loading');
  // The unlit picture only matches the top of the page, not a reload further down
  const [atTop, setAtTop] = useState(true);

  // Layout effect: its cleanup runs before the elements are detached, so no
  // late scroll event can reach refs that are already empty
  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let cancelled = false;
    let bulb = null;
    let failed = false;
    let raf = 0;
    let last = 0;
    let current = 0;
    let drawn = -1;

    const goal = () => {
      const rect = track.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(stage).top) || 0;
      const distance = rect.height - stage.offsetHeight;
      return distance > 0 ? Math.min(1, Math.max(0, (top - rect.top) / distance)) : 0;
    };

    const applyStory = () => {
      const s = storyAt(current);
      heroRef.current.style.opacity = s.hero.opacity.toFixed(3);
      shift(heroRef.current, 0, s.hero.y);
      heroRef.current.style.pointerEvents = s.hero.opacity > 0.2 ? 'auto' : 'none';
      titleCanvasRef.current.style.opacity = s.hero.opacity.toFixed(3);
      // A full-screen layer costs drawing time even when it is see-through
      titleCanvasRef.current.style.visibility = s.hero.opacity > 0.005 ? 'visible' : 'hidden';
      titleCanvasRef.current.dataset.active = s.hero.opacity > 0.2 ? '1' : '0';
      titleSyncRef.current?.();

      show(vmRef.current, s.vision.opacity);
      const vmX = (1 - s.vision.enter) * 84 + s.vision.exit * 56;
      shift(visionRef.current, -vmX);
      shift(missionRef.current, vmX);

      show(initiativeRef.current, s.initiative.opacity);
      shift(initiativeLeftRef.current, -(1 - s.initiative.enter) * 64 - s.initiative.exit * 44);
      shift(initiativeRightRef.current, (1 - s.initiative.enter) * 48 + s.initiative.exit * 36);

      const anyPillar = s.pillars.some((c) => c.opacity > 0.005);
      pillarsRef.current.style.visibility = anyPillar ? 'visible' : 'hidden';
      pillarsRef.current.style.pointerEvents = anyPillar ? 'auto' : 'none';
      s.pillars.forEach((c, i) => {
        const el = pillarRefs.current[i];
        el.style.opacity = c.opacity.toFixed(3);
        shift(el, 0, c.y, c.scale);
      });
    };

    const tick = (now) => {
      raf = 0;
      if (cancelled) return;
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      const target = goal();
      current =
        reduceMotion || Math.abs(target - current) < SETTLED
          ? target
          : current + (target - current) * (1 - Math.exp(-dt * 9));
      if (current !== drawn) applyStory();
      drawn = current;
      bulb?.setProgress(current);
      const pointerMoving = bulb?.render(dt);
      if (current !== target || pointerMoving) wake();
    };
    function wake() {
      if (!raf && !cancelled) raf = requestAnimationFrame(tick);
    }

    const onScroll = () => {
      if (goal() !== drawn) wake();
    };
    const onResize = () => {
      bulb?.resize(stage.clientWidth, stage.clientHeight);
      drawn = -1;
      wake();
    };
    const onPointerMove = (e) => {
      if (!bulb || e.pointerType === 'touch') return;
      const rect = stage.getBoundingClientRect();
      bulb.setPointer(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        ((e.clientY - rect.top) / rect.height) * 2 - 1
      );
      wake();
    };

    current = goal();
    setAtTop(current < 0.01);
    applyStory();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    stage.addEventListener('pointermove', onPointerMove, { passive: true });

    const fail = () => {
      if (cancelled || failed) return;
      failed = true;
      bulb?.dispose();
      bulb = null;
      setBulbState('failed');
    };
    // Three.js is its own download, so the text never waits for it.
    // Preload fetches it alongside the page instead of after it.
    import(/* webpackPreload: true */ './bulb/createBulb')
      .then(async ({ createBulb }) => {
        if (cancelled) return;
        const created = createBulb(canvas, { reduceMotion, onLost: fail });
        // Prepare the 3D in the background; drawing right away would freeze the page
        await created.prepare();
        if (cancelled || failed) {
          created.dispose();
          return;
        }
        bulb = created;
        onResize();
        setBulbState('ready');
      })
      .catch(fail);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      stage.removeEventListener('pointermove', onPointerMove);
      bulb?.dispose();
    };
  }, []);

  return (
    <div ref={trackRef} className="lp-scrolly-track">
      <div ref={stageRef} className="lp-scrolly-sticky">
        {bulbState === 'failed' ? (
          <img className="lp-bulb-still" src={bulbStill} alt="" />
        ) : null}
        {/* Framed exactly like the 3D view, which then fades in on top of it */}
        {bulbState !== 'failed' && atTop ? (
          <img className="lp-bulb-still" src={bulbOff} alt="" />
        ) : null}
        <canvas
          ref={canvasRef}
          className={`lp-sequence-canvas ${bulbState === 'ready' ? 'is-ready' : ''}`}
          aria-hidden="true"
        />
        <div className="lp-canvas-subtle-grid" aria-hidden="true" />

        <div className="lp-hero-overlay">
          <div ref={heroRef} className="lp-hero-title-wrap">
            <ShatterTitle canvasRef={titleCanvasRef} syncRef={titleSyncRef} />
            <p className="lp-hero-subtitle">Student Centre for Innovation in Engineering and Technology</p>
          </div>
        </div>

        <VisionMission containerRef={vmRef} visionRef={visionRef} missionRef={missionRef} />

        <section
          ref={initiativeRef}
          className="lp-beat-layer"
          aria-label="Initiative of the 1990 Batch of NIT Trichy"
        >
          <div className="lp-initiative-grid">
            <div ref={initiativeLeftRef} className="lp-initiative-left">
              <span className="lp-initiative-vertical">{INITIATIVE_COPY.eyebrow}</span>
              <h2 className="lp-initiative-headline">{INITIATIVE_COPY.headline}</h2>
            </div>
            <div ref={initiativeRightRef} className="lp-initiative-right">
              {INITIATIVE_COPY.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
          </div>
        </section>

        <Pillars containerRef={pillarsRef} cardRefs={pillarRefs} />
      </div>
    </div>
  );
}
