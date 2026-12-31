import { useEffect, useState } from 'react';
import axios from 'axios';
import { BACKUP_PHOTOS } from './backupPhotos';

const API_BASE = process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '';
// Same allowance as the team page: the database can be slow right after a restart
const FETCH_TIMEOUT_MS = 20000;
// Visitors see the backup after this long; the real photos still replace it if they arrive
const BACKUP_AFTER_MS = 6000;

// Resolves once the browser has the photo in a form the 3D carousel may draw
const canLoad = ({ src }) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = resolve;
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });

// Photos chosen in the admin portal and stored in Firebase like the team photos, or the backup photos if that fails. null while loading.
export default function useHomePhotos() {
  const [photos, setPhotos] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const show = (list) => {
      if (!cancelled) setPhotos(list);
    };
    const slow = setTimeout(() => show(BACKUP_PHOTOS), BACKUP_AFTER_MS);
    const fetchPhotos = async () => {
      let list = [];
      try {
        const res = await axios.get(`${API_BASE}/api/home-photos`, { timeout: FETCH_TIMEOUT_MS });
        list = res.data.data.map(({ url, title, alt }) => ({ src: `${API_BASE}${url}`, title, alt }));
        if (list.length) await Promise.any(list.map(canLoad));
      } catch (err) {
        console.error('Failed to load the home page photos:', err);
        list = [];
      }
      clearTimeout(slow);
      show(list.length ? list : BACKUP_PHOTOS);
    };
    fetchPhotos();
    return () => {
      cancelled = true;
      clearTimeout(slow);
    };
  }, []);

  return photos;
}
