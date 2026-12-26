// Where the sun and moon are overhead right now, from the clock alone.
// Sun: Astronomical Almanac low-precision series. Moon: main terms of Meeus ch. 47.
(function (root) {
  const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R);
  const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;

  function ground(lambda, beta, eps, gmst) {
    const x = cos(beta) * cos(lambda);
    const y = cos(eps) * cos(beta) * sin(lambda) - sin(eps) * sin(beta);
    const z = sin(eps) * cos(beta) * sin(lambda) + cos(eps) * sin(beta);
    return { lat: Math.asin(z) / R, lon: wrap(Math.atan2(y, x) / R - gmst) };
  }

  function sky(date) {
    const dUT = date.getTime() / 86400000 + 2440587.5 - 2451545;
    const d = dUT + 69.2 / 86400, T = d / 36525;          // terrestrial time for the orbits
    const gmst = 280.46061837 + 360.98564736629 * dUT;
    const eps = 23.439291 - 0.0130042 * T;

    const g = 357.52911 + 35999.05029 * T;
    const sunL = 280.46646 + 36000.76983 * T + 1.914602 * sin(g) + 0.019993 * sin(2 * g)
      + 0.000289 * sin(3 * g) - 0.00569;

    const L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T;
    const M = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T;
    const moonL = L + 6.288774 * sin(M) + 1.274027 * sin(2 * D - M) + 0.658314 * sin(2 * D)
      + 0.213618 * sin(2 * M) - 0.185116 * sin(g) - 0.114332 * sin(2 * F)
      + 0.058793 * sin(2 * D - 2 * M) + 0.057066 * sin(2 * D - g - M) + 0.053322 * sin(2 * D + M)
      + 0.045758 * sin(2 * D - g) - 0.040923 * sin(g - M) - 0.034720 * sin(D)
      - 0.030383 * sin(g + M) + 0.015327 * sin(2 * D - 2 * F);
    const moonB = 5.128122 * sin(F) + 0.280602 * sin(M + F) + 0.277693 * sin(M - F)
      + 0.173237 * sin(2 * D - F) + 0.055413 * sin(2 * D - M + F) + 0.046271 * sin(2 * D - M - F)
      + 0.032573 * sin(2 * D + F) + 0.017198 * sin(2 * M + F);

    const elong = Math.acos(cos(moonB) * cos(moonL - sunL)) / R;
    return {
      sun: ground(sunL, 0, eps, gmst),
      moon: ground(moonL, moonB, eps, gmst),
      moonLit: (1 - cos(elong)) / 2,
      waxing: sin(moonL - sunL) > 0,
    };
  }

  function altitude(p, lat, lon) {   // geometric height of a body above the horizon, degrees
    return Math.asin(sin(lat) * sin(p.lat) + cos(lat) * cos(p.lat) * cos(lon - p.lon)) / R;
  }

  root.ASTRO = { sky, altitude };
  if (typeof module !== 'undefined') module.exports = root.ASTRO;
})(typeof window !== 'undefined' ? window : globalThis);
