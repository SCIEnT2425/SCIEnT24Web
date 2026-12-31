import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import Home from '../../pages/Home';

jest.mock('axios', () => ({ post: jest.fn() }));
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

test('without 3D support the page still shows the still bulb, all text and the photos', async () => {
  const { container, unmount } = render(<Home />);
  await waitFor(() => expect(container.querySelector('.lp-bulb-still')).toBeInTheDocument());
  ['OUR VISION', 'OUR MISSION', 'OF THE 1990 BATCH OF NIT TRICHY', 'Mentorship', 'Where is SCIEnT located?', 'Send message'].forEach(
    (text) => expect(screen.getByText(text)).toBeInTheDocument()
  );
  expect(container.querySelectorAll('.lp-photo-strip img')).toHaveLength(6);
  expect(screen.queryByText(/open 24\/7$/i, { selector: 'span' })).toBeNull();
  expect(screen.queryByText(/scroll to disassemble/i)).toBeNull();
  unmount();
  expect(document.querySelector('.lp-shatter-canvas')).toBeNull();
});
