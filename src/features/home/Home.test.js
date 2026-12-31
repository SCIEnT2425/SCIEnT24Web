import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import Home from '../../pages/Home';

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('ogl', () => ({})); // ships untranspiled modules Jest cannot read; unused without WebGL
// Same outcome as a browser that cannot start 3D
jest.mock('./bulb/createBulb', () => ({
  createBulb: () => {
    throw new Error('Error creating WebGL context.');
  },
}));

beforeAll(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);
});

const photoSources = (container) =>
  [...container.querySelectorAll('.lp-photo-strip img')].map((img) => img.getAttribute('src'));

// Pretends to be the browser loading (or failing to load) a photo
const mockImage = (event) => {
  global.Image = class {
    set src(value) {
      setTimeout(() => this[event](), 0);
    }
  };
};
const RealImage = global.Image;
afterEach(() => {
  global.Image = RealImage;
  if (jest.isMockFunction(console.error)) console.error.mockRestore();
});

beforeEach(() => {
  axios.get.mockReset().mockRejectedValue(new Error('server is down'));
});

const fromAdmin = ['a', 'b', 'c'].map((n) => ({ url: `/api/home-photos/${n}/image?v=1`, title: n, alt: n }));

test('shows the photos chosen in the admin portal, in their order', async () => {
  mockImage('onload');
  axios.get.mockResolvedValue({ data: { data: fromAdmin } });
  const { container } = render(<Home />);
  await waitFor(() => expect(photoSources(container)).toEqual(fromAdmin.map((p) => p.url)));
});

test.each([
  ['the admin has chosen none', () => axios.get.mockResolvedValue({ data: { data: [] } })],
  ['the server is down', () => {}],
  [
    'Firebase cannot be reached',
    () => {
      mockImage('onerror');
      axios.get.mockResolvedValue({ data: { data: fromAdmin } });
    },
  ],
])('shows the 6 backup photos when %s', async (_, arrange) => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  arrange();
  const { container } = render(<Home />);
  await waitFor(() => expect(photoSources(container)).toHaveLength(6));
  expect(photoSources(container)).not.toContain(fromAdmin[0].url);
});

test('a slow server shows the backup first, then the admin photos', async () => {
  mockImage('onload');
  let answer;
  axios.get.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  const { container } = render(<Home />);
  expect(photoSources(container)).toHaveLength(0);
  await waitFor(() => expect(photoSources(container)).toHaveLength(6), { timeout: 8000 });
  answer({ data: { data: fromAdmin } });
  await waitFor(() => expect(photoSources(container)).toEqual(fromAdmin.map((p) => p.url)));
}, 12000);

test('one photo that fails to load does not hide the others', async () => {
  global.Image = class {
    set src(value) {
      setTimeout(() => (value === fromAdmin[0].url ? this.onerror() : this.onload()), 0);
    }
  };
  axios.get.mockResolvedValue({ data: { data: fromAdmin } });
  const { container } = render(<Home />);
  await waitFor(() => expect(photoSources(container)).toHaveLength(3));
});

test('without 3D support the page still shows the still bulb and all text', async () => {
  const { container, unmount } = render(<Home />);
  await waitFor(() => expect(container.querySelector('.lp-bulb-still')).toBeInTheDocument());
  ['OUR VISION', 'OUR MISSION', 'OF THE 1990 BATCH OF NIT TRICHY', 'Mentorship', 'Where is SCIEnT located?', 'Send message'].forEach(
    (text) => expect(screen.getByText(text)).toBeInTheDocument()
  );
  expect(screen.queryByText(/open 24\/7$/i, { selector: 'span' })).toBeNull();
  expect(screen.queryByText(/scroll to disassemble/i)).toBeNull();
  unmount();
  expect(document.querySelector('.lp-shatter-canvas')).toBeNull();
});
