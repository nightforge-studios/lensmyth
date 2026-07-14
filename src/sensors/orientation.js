/**
 * Compass heading from DeviceOrientationEvent.
 *
 * Platform rules: permission must be requested from a user gesture (a pinch),
 * so call `startCompass()` from a select handler, and stop the returned
 * watcher in your screen's onExit.
 */

/** @returns {Promise<'granted'|'denied'|'unsupported'>} */
export async function requestOrientationPermission() {
  const DOE = globalThis.DeviceOrientationEvent;
  if (!DOE) return 'unsupported';
  if (typeof DOE.requestPermission === 'function') {
    try {
      return await DOE.requestPermission();
    } catch {
      return 'denied';
    }
  }
  return 'granted'; // platforms without an explicit permission gate
}

/**
 * Subscribe to compass headings (0-360°, 0 = north), permission already granted.
 * Heading is `webkitCompassHeading` where available (true heading), otherwise
 * derived from `alpha`. Callback receives `null` when the device can't say.
 *
 * @param {(heading: number|null) => void} onHeading
 * @returns {() => void} stop watching
 */
export function watchHeading(onHeading) {
  const handler = (e) => {
    const heading =
      typeof e.webkitCompassHeading === 'number'
        ? e.webkitCompassHeading
        : e.alpha != null
          ? (360 - e.alpha) % 360
          : null;
    onHeading(heading);
  };
  globalThis.addEventListener('deviceorientation', handler);
  return () => globalThis.removeEventListener('deviceorientation', handler);
}

/**
 * Permission flow + subscription in one call (invoke from a select handler).
 * @param {(heading: number|null) => void} onHeading
 * @returns {Promise<() => void>} stop watching
 * @throws {Error} when permission is denied or the API is unsupported
 */
export async function startCompass(onHeading) {
  const state = await requestOrientationPermission();
  if (state !== 'granted') throw new Error(`orientation permission: ${state}`);
  return watchHeading(onHeading);
}
