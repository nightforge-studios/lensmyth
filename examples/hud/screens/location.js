import { getPosition } from '../../../src/sensors/geolocation.js';
import { center, hint, button, el } from '../../../src/ui/components.js';

const lat = el('p', { class: 'readout big', text: 'Lat —' });
const lon = el('p', { class: 'readout big', text: 'Lon —' });
const acc = el('p', { class: 'readout dim', text: 'Accuracy —' });

// Geolocation permission must come from a user gesture (a pinch).
const getBtn = button('Get location', async () => {
  acc.textContent = 'Locating…';
  try {
    const pos = await getPosition();
    lat.textContent = `Lat ${pos.coords.latitude.toFixed(5)}`;
    lon.textContent = `Lon ${pos.coords.longitude.toFixed(5)}`;
    acc.textContent = `±${Math.round(pos.coords.accuracy)} m`;
  } catch (err) {
    acc.textContent = `Error: ${err.message}`;
  }
}, { autofocus: true });

export default {
  id: 'location',
  title: 'Location',

  render({ el: screen }) {
    screen.append(center(lat, lon, acc, getBtn), hint('Swipe up to ‹ Back · Pinch to select'));
  },
};
