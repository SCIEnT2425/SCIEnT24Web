import { useState } from 'react';
import { FAQ_ITEMS } from '../data/scientContent';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (idx) => {
    setOpenIndex((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <section id="faqs" className="normal-section sl-faq-section" aria-labelledby="faq-heading">
      <div className="section-ambient-glow" aria-hidden="true" />
      <div className="section-shell">
        <header className="section-header">
          <h2 id="faq-heading" className="faq-heading">
            Frequently Asked Questions
          </h2>
        </header>

        <div className="sl-faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className={`faq-card ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${idx}`}
                  onClick={() => toggle(idx)}
                >
                  <span className="sl-faq-question">{item.question}</span>
                  <span className="faq-toggle" aria-hidden="true">
                    +
                  </span>
                </button>
                <div
                  id={`faq-panel-${idx}`}
                  className="faq-panel"
                  aria-hidden={!isOpen}
                >
                  <div className="faq-panel-inner">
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
