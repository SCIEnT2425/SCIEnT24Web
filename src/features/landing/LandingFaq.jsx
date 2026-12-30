import { useState } from 'react';
import { FAQ_ITEMS } from './content';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (idx) => {
    setOpenIndex((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <section id="faq" className="lp-normal-section lp-faq-section" aria-labelledby="faq-heading">
      <div className="lp-section-ambient-glow" aria-hidden="true" />
      <div className="lp-section-shell">
        <header className="lp-section-header">
          <h2 id="faq-heading" className="lp-faq-heading">
            Frequently Asked Questions
          </h2>
        </header>

        <div className="lp-faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className={`lp-faq-card ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="lp-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${idx}`}
                  onClick={() => toggle(idx)}
                >
                  <span className="lp-faq-question">{item.question}</span>
                  <span className="lp-faq-toggle" aria-hidden="true">
                    +
                  </span>
                </button>
                <div
                  id={`faq-panel-${idx}`}
                  className="lp-faq-panel"
                  aria-hidden={!isOpen}
                >
                  <div className="lp-faq-panel-inner">
                    <p>{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
