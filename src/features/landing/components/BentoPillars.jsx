import { PILLAR_BLOCKS } from '../data/scientContent';

function BentoCard({ block, index, cardRef }) {
  const handlePointerMove = (e) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const angle = (Math.atan2(y - rect.height / 2, x - rect.width / 2) * 180) / Math.PI + 90;
    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    el.style.setProperty('--comet-angle', `${angle.toFixed(1)}deg`);
  };

  return (
    <article
      ref={cardRef}
      className={`bento-card bento-slot-${index}`}
      onPointerMove={handlePointerMove}
    >
      <span className="bento-comet-border" aria-hidden="true" />
      <span className="bento-comet-spotlight" aria-hidden="true" />
      <div className="bento-card-inner">
        <span className="bento-label">{block.label}</span>
        <h3 className="bento-title">{block.title}</h3>
        <p className="bento-desc">{block.description}</p>
      </div>
    </article>
  );
}

export default function BentoPillars({ containerRef, cardRefs }) {
  const topRow = PILLAR_BLOCKS.slice(0, 3);
  const bottomRow = PILLAR_BLOCKS.slice(3, 6);

  return (
    <section
      ref={containerRef}
      id="pillars"
      className="beat-layer beat-pillars"
      aria-label="SCIEnT Core Pillars"
    >
      <div className="bento-frame">
        <div className="bento-row bento-row-top">
          {topRow.map((block, i) => (
            <BentoCard
              key={block.label}
              block={block}
              index={i}
              cardRef={(el) => {
                cardRefs.current[i] = el;
              }}
            />
          ))}
        </div>

        <div className="bento-diagram-spacer" aria-hidden="true" />

        <div className="bento-row bento-row-bottom">
          {bottomRow.map((block, i) => (
            <BentoCard
              key={block.label}
              block={block}
              index={i + 3}
              cardRef={(el) => {
                cardRefs.current[i + 3] = el;
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
