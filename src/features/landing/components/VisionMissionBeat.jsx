import { useRef } from 'react';
import { MISSION_POINTS, VISION_POINTS } from '../data/scientContent';

const PARTICLES = [
  { x: '14%', y: '18%', size: 2.5, delay: '0s', dur: '7s' },
  { x: '78%', y: '14%', size: 2, delay: '1.4s', dur: '8.5s' },
  { x: '42%', y: '72%', size: 3, delay: '0.7s', dur: '6.5s' },
  { x: '86%', y: '62%', size: 2, delay: '2.1s', dur: '9s' },
  { x: '24%', y: '84%', size: 2.2, delay: '3.0s', dur: '7.8s' },
  { x: '62%', y: '34%', size: 1.8, delay: '1.1s', dur: '8.2s' },
];

function GoldGlassCard({ eyebrow, title, points, side, cardRef }) {
  const innerRef = useRef(null);

  const handlePointerMove = (e) => {
    const el = innerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const tiltX = (0.5 - py) * 9;
    const tiltY = (px - 0.5) * 11;
    el.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
    el.style.setProperty('--glow-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--glow-y', `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <div ref={cardRef} className={`vm-card-slot vm-card-${side}`}>
      <article
        ref={innerRef}
        className="vm-card"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="vm-particles" aria-hidden="true">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="vm-particle"
              style={{
                left: p.x,
                top: p.y,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>

        <div className="vm-card-content">
          <h2 className="vm-title">{title}</h2>
          <ul className="vm-list">
            {points.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>
      </article>
    </div>
  );
}

export default function VisionMissionBeat({ containerRef, visionRef, missionRef }) {
  return (
    <section
      ref={containerRef}
      id="vision"
      className="beat-layer beat-vision-mission"
      aria-label="Our Vision and Our Mission"
    >
      <div className="vm-grid">
        <GoldGlassCard
          cardRef={visionRef}
          side="left"
          eyebrow="01 / PURPOSE"
          title="OUR VISION"
          points={VISION_POINTS}
        />
        <GoldGlassCard
          cardRef={missionRef}
          side="right"
          eyebrow="02 / EXECUTION"
          title="OUR MISSION"
          points={MISSION_POINTS}
        />
      </div>
    </section>
  );
}
