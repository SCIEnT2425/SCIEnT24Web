import Contact from '../components/Contact';
import Footer from '../components/footer';
import LandingFaq from '../features/home/LandingFaq';
import PhotoCarousel from '../features/home/PhotoCarousel';
import ScrollStage from '../features/home/ScrollStage';
import '../features/home/landing.css';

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
