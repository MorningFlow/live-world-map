// Cities pinned on the map. Add, remove or reorder freely.
// zone: IANA time zone name. label: 'below' (default), 'above', 'left', 'right', 'below-left' or 'below-right'.
// off: true starts hidden. Built-in cities can be switched on and off in Lively (Customise); ones you add here always show.
// The city that shares your PC's time zone gets the larger highlighted pin.
window.CITIES = [
  { name: 'Los Angeles', lat: 34.05,  lon: -118.24, zone: 'America/Los_Angeles' },
  { name: 'New York',    lat: 40.71,  lon: -74.01,  zone: 'America/New_York' },
  { name: 'São Paulo',   lat: -23.55, lon: -46.63,  zone: 'America/Sao_Paulo', label: 'right' },
  { name: 'London',      lat: 51.51,  lon: -0.13,   zone: 'Europe/London' },
  { name: 'Cairo',       lat: 30.04,  lon: 31.24,   zone: 'Africa/Cairo', label: 'above' },
  { name: 'Dubai',       lat: 25.20,  lon: 55.27,   zone: 'Asia/Dubai', label: 'below-left' },
  { name: 'Mumbai',      lat: 19.08,  lon: 72.88,   zone: 'Asia/Kolkata', label: 'right' },
  { name: 'Singapore',   lat: 1.35,   lon: 103.82,  zone: 'Asia/Singapore' },
  { name: 'Tokyo',       lat: 35.68,  lon: 139.69,  zone: 'Asia/Tokyo' },
  { name: 'Sydney',      lat: -33.87, lon: 151.21,  zone: 'Australia/Sydney' },
  { name: 'Honolulu',    lat: 21.31,  lon: -157.86, zone: 'Pacific/Honolulu', label: 'below-right', off: true },
  { name: 'Mexico City', lat: 19.43,  lon: -99.13,  zone: 'America/Mexico_City', off: true },
  { name: 'Buenos Aires', lat: -34.60, lon: -58.38, zone: 'America/Argentina/Buenos_Aires', off: true },
  { name: 'Johannesburg', lat: -26.20, lon: 28.05,  zone: 'Africa/Johannesburg', off: true },
  { name: 'Moscow',      lat: 55.76,  lon: 37.62,   zone: 'Europe/Moscow', label: 'right', off: true },
  { name: 'Delhi',       lat: 28.61,  lon: 77.21,   zone: 'Asia/Kolkata', label: 'above', off: true },
  { name: 'Perth',       lat: -31.95, lon: 115.86,  zone: 'Australia/Perth', label: 'left', off: true },
  { name: 'Auckland',    lat: -36.85, lon: 174.76,  zone: 'Pacific/Auckland', label: 'above', off: true },
];
