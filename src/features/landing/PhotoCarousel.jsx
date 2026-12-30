import { useState } from 'react';
import FlexCarousel from './FlexCarousel';
import facility from '../../assets/home1.jpeg';
import openHouse from '../../assets/home2.jpg';
import machining from '../../assets/home3.jpg';
import team from '../../assets/home4.JPG';
import transfinitte from '../../assets/home5.jpg';
import eSummit from '../../assets/home6.jpg';

const PHOTOS = [
  { src: facility, alt: 'Inside the SCIEnT facility', title: 'The Facility' },
  { src: machining, alt: 'Students working at a lathe', title: 'Machining' },
  { src: openHouse, alt: 'Project stalls at the Open House exhibition', title: 'Open House' },
  { src: team, alt: 'Students in safety helmets at SCIEnT', title: 'At SCIEnT' },
  { src: transfinitte, alt: 'Guests on stage at the TransfiNITTe valediction', title: 'TransfiNITTe' },
  { src: eSummit, alt: 'An award being presented at the E-Summit', title: 'E-Summit' },
];

function hasWebGL2() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export default function PhotoCarousel() {
  const [canBend] = useState(hasWebGL2);
  return (
    <section className="lp-carousel-section" aria-label="Photos">
      {canBend ? (
        <FlexCarousel items={PHOTOS} />
      ) : (
        <div className="lp-photo-strip">
          {PHOTOS.map(({ src, alt }) => (
            <img key={src} src={src} alt={alt} loading="lazy" />
          ))}
        </div>
      )}
    </section>
  );
}
