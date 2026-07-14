/**
 * Promise/unsubscribe wrappers over the Geolocation API.
 * Like orientation, the first call must come from a user gesture (a pinch).
 */

const DEFAULTS = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };

/**
 * One-shot position fix.
 * @param {PositionOptions} [options]
 * @returns {Promise<GeolocationPosition>}
 */
export function getPosition(options = {}) {
  return new Promise((resolve, reject) => {
    const geo = globalThis.navigator?.geolocation;
    if (!geo) return reject(new Error('geolocation unsupported'));
    geo.getCurrentPosition(
      resolve,
      (err) => reject(new Error(err.message || `geolocation error (${err.code})`)),
      { ...DEFAULTS, ...options },
    );
  });
}

/**
 * Continuous position updates.
 * @param {(pos: GeolocationPosition) => void} onPosition
 * @param {(err: Error) => void} [onError]
 * @param {PositionOptions} [options]
 * @returns {() => void} stop watching
 */
export function watchPosition(onPosition, onError, options = {}) {
  const geo = globalThis.navigator?.geolocation;
  if (!geo) {
    onError?.(new Error('geolocation unsupported'));
    return () => {};
  }
  const id = geo.watchPosition(
    onPosition,
    (err) => onError?.(new Error(err.message || `geolocation error (${err.code})`)),
    { ...DEFAULTS, ...options },
  );
  return () => geo.clearWatch(id);
}
