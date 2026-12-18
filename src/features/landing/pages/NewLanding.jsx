import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../landing.css';
import ContactSection from '../components/ContactSection';
import FaqSection from '../components/FaqSection';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import ScrollytellingStage from '../components/ScrollytellingStage';

export default function NewLanding() {
  const stageRef = useRef(null);
  const navigate = useNavigate();

  const handleNavigate = useCallback((item) => {
    // links with a `to` open a real page of the main site
    if (item.to) {
      navigate(item.to);
      return;
    }
    if (typeof item.scrollProgress === 'number' && stageRef.current) {
      const track = stageRef.current;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const maxScroll = Math.max(0, track.offsetHeight - window.innerHeight);
      const targetY = trackTop + item.scrollProgress * maxScroll;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }

    if (item.href && item.href.startsWith('#')) {
      const target = document.querySelector(item.href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [navigate]);

  return (
    <div className="scient-landing">
      <Navbar onNavigate={handleNavigate} />

      <main>
        <ScrollytellingStage stageRef={stageRef} />
        <FaqSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
