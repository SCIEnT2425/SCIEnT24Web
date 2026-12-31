import facility from '../../assets/home1.jpeg';
import openHouse from '../../assets/home2.jpg';
import machining from '../../assets/home3.jpg';
import team from '../../assets/home4.JPG';
import transfinitte from '../../assets/home5.jpg';
import eSummit from '../../assets/home6.jpg';

// Backup only: the home page shows the admin portal's photos from Firebase, and
// falls back to these when there are none or they cannot be loaded
export const BACKUP_PHOTOS = [
  { src: facility, alt: 'Inside the SCIEnT facility', title: 'The Facility' },
  { src: machining, alt: 'Students working at a lathe', title: 'Machining' },
  { src: openHouse, alt: 'Project stalls at the Open House exhibition', title: 'Open House' },
  { src: team, alt: 'Students in safety helmets at SCIEnT', title: 'At SCIEnT' },
  { src: transfinitte, alt: 'Guests on stage at the TransfiNITTe valediction', title: 'TransfiNITTe' },
  { src: eSummit, alt: 'An award being presented at the E-Summit', title: 'E-Summit' },
];
