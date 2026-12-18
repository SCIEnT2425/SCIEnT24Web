import { useState } from 'react';
import { CONTACT_GROUPS } from '../data/scientContent';

const SOCIAL_LINKS = [
  {
    name: 'Email SCIEnT',
    href: 'mailto:scient@nitt.edu',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/scient_nitt/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/scient-nitt/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M8 11v5M8 8v.01M12 16v-5m0 2a2.5 2.5 0 0 1 5 0v3" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    href: 'https://github.com/scient-nitt',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 19c-4.5 1.4-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
      </svg>
    ),
  },
];

export default function ContactSection() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState('idle');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (status === 'sent') setStatus('idle');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setStatus('sent');
  };

  const mailtoHref = `mailto:scient@nitt.edu?subject=${encodeURIComponent(
    form.subject || 'Inquiry via SCIEnT Website'
  )}&body=${encodeURIComponent(
    `Name: ${form.name}\nEmail: ${form.email}\n\n${form.message}`
  )}`;

  return (
    <section id="contact" className="normal-section contact-section" aria-labelledby="contact-heading">
      <div className="section-shell">
        <div className="contact-card">
          <div className="contact-info">
            <span className="section-eyebrow">CONTACT US</span>
            <h2 id="contact-heading" className="contact-heading">
              Talk to the SCIEnT team
            </h2>
            <p className="contact-intro">
              Have an idea ready to prototype, need lab access, or want to collaborate across
              disciplines? Connect with our student coordinators anytime.
            </p>

            <div className="contact-groups">
              {CONTACT_GROUPS.map((group) => (
                <div key={group.role} className="contact-group">
                  <span className="contact-group-role">{group.role}</span>
                  <div className="contact-group-list">
                    {group.members.map((member) => (
                      <div key={member.phone} className="contact-member">
                        <span className="contact-name">{member.name}</span>
                        <a
                          href={`tel:${member.phone.replace(/\s+/g, '')}`}
                          className="contact-phone"
                        >
                          {member.phone}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="contact-footer-meta">
              <div className="contact-socials" aria-label="SCIEnT social links">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.name}
                    href={s.href}
                    target={s.href.startsWith('http') ? '_blank' : undefined}
                    rel={s.href.startsWith('http') ? 'noreferrer' : undefined}
                    aria-label={s.name}
                    title={s.name}
                    className="social-pill"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>

              <div className="contact-location">
                <span className="location-dot" aria-hidden="true" />
                <span>SCIEnT, NIT Trichy</span>
              </div>
            </div>
          </div>

          <div className="contact-form-wrap">
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="form-row-two">
                <label className="form-field">
                  <span>Name</span>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="Your full name"
                    value={form.name}
                    onChange={handleChange}
                  />
                </label>

                <label className="form-field">
                  <span>Email</span>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="you@nitt.edu"
                    value={form.email}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <label className="form-field">
                <span>Subject</span>
                <input
                  type="text"
                  name="subject"
                  placeholder="Prototype support, workshop, or lab access"
                  value={form.subject}
                  onChange={handleChange}
                />
              </label>

              <label className="form-field">
                <span>Message</span>
                <textarea
                  name="message"
                  rows="5"
                  required
                  placeholder="Tell us about what you are building..."
                  value={form.message}
                  onChange={handleChange}
                />
              </label>

              <div className="form-footer">
                <span className="form-note">We usually reply within a few days.</span>
                <button type="submit" className="btn-gold">
                  <span>Send message</span>
                </button>
              </div>

              {status === 'sent' && (
                <div className="form-confirmation" role="status">
                  <p>
                    Thank you, <strong>{form.name}</strong>. Your message is ready — you can also{' '}
                    <a href={mailtoHref}>open your email client to send directly to scient@nitt.edu</a>.
                  </p>
                </div>
              )}
            </form>
          </div>
        </div>

      </div>
    </section>
  );
}
