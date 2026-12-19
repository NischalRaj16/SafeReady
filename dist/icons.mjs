const paths = {
  book:'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
  radio:'<circle cx="12" cy="12" r="2"/><path d="M7.8 7.7a6 6 0 0 0 0 8.6m8.4-8.6a6 6 0 0 1 0 8.6M4.8 4.6a10.2 10.2 0 0 0 0 14.8M19.2 4.6a10.2 10.2 0 0 1 0 14.8"/>',
  contacts:'<path d="M15 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 0 1 0 7m2 1a4 4 0 0 1 3 4"/><circle cx="9.5" cy="7" r="4"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  phone:'<path d="m6 3 3-1 3 6-3 2c1 3 3 5 6 6l2-3 5 3-1 4c-1 3-6 2-11-2C4 13 2 6 6 3z"/>',
  pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  message:'<path d="M20 14a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3z"/><path d="M7 8h9M7 12h6"/>',
  quake:'<path d="M1 13h5l3-8 4 15 3-12 2 5h5"/>',
  flood:'<path d="M2 9c2 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 14c2 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 19c2 0 3-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2"/>',
  trail:'<path d="m2 19 8-14 5 8 3-5 5 11zM7.5 9.5l2.5 2 2-2"/>',
  shield:'<path d="m12 2 8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z"/><path d="m8 12 3 3 5-6"/>',
  plus:'<path d="M8.5 3h7v5.5H21v7h-5.5V21h-7v-5.5H3v-7h5.5z"/>',
  badge:'<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m12 7 1.2 2.5 2.8.4-2 2 .4 2.8-2.4-1.3-2.4 1.3.4-2.8-2-2 2.8-.4z"/>',
  house:'<path d="m2 11 10-8 10 8M5 10v11h14V10M10 21v-7h4v7"/>',
  list:'<path d="m3 6 1.5 1.5L7 4m3 2h11M3 13l1.5 1.5L7 11m3 2h11M3 20l1.5 1.5L7 18m3 2h11"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 7-2 7-6 3 2-7z"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  // The main navigation has asked for "heart" since it was written; without it the
  // Wellness tracker item rendered an empty 20x20 box on every page.
  heart:'<path d="M12 20s-7-4.4-9.2-8.4A5.4 5.4 0 0 1 12 6.2a5.4 5.4 0 0 1 9.2 5.4C19 15.6 12 20 12 20z"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-.6 4"/><path d="M20 5v6h-6"/>',
  alert:'<path d="M12 4 2.8 19.2A1 1 0 0 0 3.7 21h16.6a1 1 0 0 0 .9-1.8z"/><path d="M12 10v4"/><circle cx="12" cy="17.4" r=".6" fill="currentColor"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
export function icon(name) {
  const path = paths[name];
  // An unknown name used to render a blank SVG that looked like a styling bug and gave
  // nothing to search for. In development it says what is missing.
  if (!path && typeof console !== 'undefined') console.warn('icon: no glyph named "' + name + '"');
  return '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(path || '')+'</svg>';
}
