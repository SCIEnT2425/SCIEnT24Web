import { useEffect, useState } from 'react';
import logo from '../assets/scient_logo.png';
import { NAV_LINKS } from '../data/scientContent';

export default function Navbar({ onNavigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (e, item) => {
    e.preventDefault();
    setOpenMenu(null);
    setMobileOpen(false);
    onNavigate(item);
  };

  return (
    <header className={`apple-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="apple-nav-inner">
        <a
          href="#home"
          className="nav-brand"
          aria-label="SCIEnT Home"
          onClick={(e) => handleLinkClick(e, { href: '#home', scrollProgress: 0 })}
        >
          <img src={logo} alt="SCIEnT logo" />
        </a>

        <nav className="sl-nav-links" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const hasChildren = Boolean(item.children?.length);
            const isOpen = openMenu === item.label;
            return (
              <div
                key={item.label}
                className={`nav-item ${hasChildren ? 'has-dropdown' : ''}`}
                onMouseEnter={() => hasChildren && setOpenMenu(item.label)}
                onMouseLeave={() => hasChildren && setOpenMenu(null)}
              >
                <a
                  href={item.href}
                  className="nav-link"
                  aria-expanded={hasChildren ? isOpen : undefined}
                  onClick={(e) => handleLinkClick(e, item)}
                >
                  {item.label}
                </a>

                {hasChildren && (
                  <div className={`nav-dropdown ${isOpen ? 'is-open' : ''}`} role="menu">
                    {item.children.map((sub) => (
                      <a
                        key={sub.label}
                        href={sub.href}
                        role="menuitem"
                        onClick={(e) => handleLinkClick(e, sub)}
                      >
                        {sub.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="nav-actions">
          

          <button
            type="button"
            className={`nav-burger ${mobileOpen ? 'is-open' : ''}`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`nav-mobile-drawer ${mobileOpen ? 'is-open' : ''}`}>
        {NAV_LINKS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="nav-mobile-link"
            onClick={(e) => handleLinkClick(e, item)}
          >
            {item.label.replace(' ▾', '')}
          </a>
        ))}
       
      </div>
    </header>
  );
}
