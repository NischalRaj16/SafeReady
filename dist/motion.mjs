// Motion is an enhancement and never a requirement.
//
// This is an emergency app, so three rules shape everything here. Safety content must
// never wait for an animation or for a library to arrive. Someone who has asked for
// reduced motion must get none, and must not download an animation library to be told
// so. And an offline visitor must see exactly the same content, just without the motion.
//
// Everything below therefore animates *from* a hidden state into the state the element
// is already in. If GSAP never loads, the element is simply there.

const reduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// Durations in seconds, matching the 100/150/200/300ms tokens the UI rules allow.
export const DURATION = { quick: 0.1, base: 0.15, calm: 0.2, slow: 0.3 };
const EASE_OUT = 'power2.out';
const EASE_IN = 'power2.in';

let pending = null;

// Resolves to gsap, or to null when motion is unwanted or unavailable. Never rejects:
// a caller must not need a try/catch to render its own content.
export function loadMotion() {
  if (reduced()) return Promise.resolve(null);
  if (window.gsap) return Promise.resolve(window.gsap);
  pending ||= new Promise(resolve => {
    const script = document.createElement('script');
    script.src = new URL('./vendor/gsap.min.js', import.meta.url).href;
    script.async = true;
    script.onload = () => resolve(window.gsap || null);
    // Offline, or blocked: no motion, no error, no empty screen.
    script.onerror = () => { pending = null; resolve(null); };
    document.head.append(script);
  });
  return pending;
}

// Fade a new element in from slightly below. `nodes` is already in the document and
// already visible; this only replays the last 200ms of its arrival.
export async function enter(nodes, { y = 6, stagger = 0, duration = DURATION.calm } = {}) {
  const list = Array.isArray(nodes) ? nodes : [nodes];
  if (!list.length) return;
  const gsap = await loadMotion();
  if (!gsap) return;
  // A node removed while the library was loading must not be animated back in.
  const live = list.filter(node => node?.isConnected);
  if (!live.length) return;
  gsap.from(live, { opacity: 0, y, duration, stagger, ease: EASE_OUT, clearProps: 'opacity,transform' });
}

// Grow a panel from slightly small and transparent. Transform and opacity only, so no
// layout is recalculated while it runs.
export async function open(node, { duration = DURATION.calm } = {}) {
  if (!node) return;
  const gsap = await loadMotion();
  if (!gsap || !node.isConnected) return;
  gsap.from(node, { opacity: 0, scale: 0.97, y: 8, duration, ease: EASE_OUT, clearProps: 'opacity,transform' });
}

// Fade a panel out and resolve when it is gone, so the caller can hide it afterwards.
// Resolves immediately when there is no motion, which keeps the close instant.
export async function close(node, { duration = DURATION.base } = {}) {
  if (!node) return;
  const gsap = await loadMotion();
  if (!gsap || !node.isConnected) return;
  await gsap.to(node, { opacity: 0, scale: 0.98, duration, ease: EASE_IN }).then(() => {
    gsap.set(node, { clearProps: 'opacity,transform' });
  });
}
