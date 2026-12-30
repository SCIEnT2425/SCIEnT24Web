import Contact from '../components/Contact';
import Footer from '../components/footer';
import LandingFaq from '../features/landing/LandingFaq';
import PhotoCarousel from '../features/landing/PhotoCarousel';
import ScrollStage from '../features/landing/ScrollStage';
import '../features/landing/landing.css';

const Home = () => (
  <div className="lp">
    <ScrollStage />
    <PhotoCarousel />
    <LandingFaq />
    <Contact />
    <Footer />
  </div>
);

export default Home;
