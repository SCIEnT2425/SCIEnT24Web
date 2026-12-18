import logo from '../assets/scient_logo.png';

const QUICK_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Contact Us', href: '#contact' },
];

const SOCIALS = [
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/scient_nitt/',
    path: 'M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm5.2-2.6a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z',
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/scient-nitt/',
    path: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h3.97V21H3V9.75Zm6.5 0h3.8v1.54h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.52 4.78 5.8V21h-3.97v-5.2c0-1.24-.02-2.84-1.8-2.84-1.8 0-2.07 1.35-2.07 2.75V21H9.5V9.75Z',
  },
  {
    name: 'Email',
    href: 'mailto:scient@nitt.edu',
    path: 'M2 5.5A2.5 2.5 0 0 1 4.5 3h15A2.5 2.5 0 0 1 22 5.5v.4l-10 6.25L2 5.9v-.4Zm0 2.75V18.5A2.5 2.5 0 0 0 4.5 21h15a2.5 2.5 0 0 0 2.5-2.5V8.25l-9.47 5.92a1 1 0 0 1-1.06 0L2 8.25Z',
  },
  {
    name: 'Facebook',
    href: '#', // TODO: add the SCIEnT Facebook page link
    path: 'M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z',
  },
];

export default function Footer() {
  return (
    <footer className="scient-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-head">
              <img src={logo} alt="" className="footer-logo" />
              <span className="footer-brand-name">SCIEnT, NIT Trichy</span>
            </div>
            <p className="footer-tagline">
              An innovation hub for research, prototyping and bringing bold ideas to life.
            </p>
          </div>

          <nav className="footer-col" aria-label="Quick links">
            <h3 className="footer-heading">Quick Links</h3>
            <ul className="sl-footer-links">
              {QUICK_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer-col">
            <h3 className="footer-heading">Get in Touch</h3>
            <ul className="footer-contact">
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={SOCIALS[2].path} fill="currentColor" />
                </svg>
                <a href="mailto:scient@nitt.edu">scient@nitt.edu</a>
              </li>
              <li>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"
                  />
                </svg>
                <span>
                  National Institute of Technology
                  <br />
                  Tiruchirappalli, Tamil Nadu
                </span>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Follow Us</h3>
            <div className="footer-socials">
              {SOCIALS.map((s) => (
                <a key={s.name} href={s.href} aria-label={s.name} target="_blank" rel="noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d={s.path} />
                  </svg>
                </a>
              ))}
            </div>
            <p className="footer-social-note">Connect with us in social media</p>
          </div>
        </div>

        <div className="sl-footer-bottom">
          <p>© {new Date().getFullYear()} SCIEnT NITT. All rights reserved.</p>
          <p>
            Made with <span className="footer-heart" aria-label="love">♥</span> by SCIEnT NITT
          </p>
        </div>
      </div>
    </footer>
  );
}
