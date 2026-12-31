import { useState } from 'react';
import FlexCarousel from './FlexCarousel';
import useHomePhotos from './useHomePhotos';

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
  const photos = useHomePhotos();
  return (
    <section className="lp-carousel-section" aria-label="Photos">
      {photos && canBend ? <FlexCarousel items={photos} /> : null}
      {photos && !canBend ? (
        <div className="lp-photo-strip">
          {photos.map(({ src, alt }) => (
            <img key={src} src={src} alt={alt} loading="lazy" />
          ))}
        </div>
      ) : null}
    </section>
  );
}
