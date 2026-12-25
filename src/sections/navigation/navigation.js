import { gsap, prefersReducedMotion } from '../../core/motion.js';
import './navigation.css';

const SCROLL_THRESHOLD = 24;

/**
 * Section 02 — Navigation / Command Interface.
 *
 * A floating bottom dock. Transparent over the hero, darkening once the page
 * scrolls. Active section comes from an IntersectionObserver, so adding the
 * real sections later needs no change here — only matching ids.
 */
export function initNavigation() {
  const nav = document.querySelector('[data-site-nav]');
  if (!nav) return { destroy() {} };

  const dock = nav.querySelector('.site-nav__dock');
  const links = Array.from(nav.querySelectorAll('[data-nav-link]'));
  const reduced = prefersReducedMotion();

  const linksById = new Map(
    links.map((link) => [link.dataset.navLink, link]),
  );

  function setActive(id) {
    for (const [key, link] of linksById) {
      if (key === id) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function onScroll() {
    nav.classList.toggle('is-scrolled', window.scrollY > SCROLL_THRESHOLD);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Observe every destination that actually exists in the document.
  const sections = links
    .map((link) => document.getElementById(link.dataset.navLink))
    .filter(Boolean);

  let observer = null;
  if (sections.length && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-42% 0px -50% 0px', threshold: 0 },
    );
    for (const section of sections) observer.observe(section);
  }

  if (document.getElementById('home')) setActive('home');

  function onClick(event) {
    const id = event.currentTarget.dataset.navLink;
    if (id && document.getElementById(id)) setActive(id);
  }
  for (const link of links) link.addEventListener('click', onClick);

  let timeline = null;

  function show() {
    if (reduced) {
      gsap.set([dock, ...links], { clearProps: 'opacity,transform' });
      return;
    }

    timeline = gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .fromTo(
        dock,
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9 },
        0,
      )
      .fromTo(
        links,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, stagger: 0.045 },
        0.28,
      );
  }

  if (reduced) {
    // Visible immediately; nothing to coordinate with the loader.
  } else {
    gsap.set(dock, { y: 26, opacity: 0 });
    gsap.set(links, { y: 12, opacity: 0 });

    if (document.documentElement.dataset.cosmosLoaded === 'true') {
      requestAnimationFrame(show);
    } else {
      window.addEventListener('cosmos:loaded', show, { once: true });
    }
  }

  return {
    destroy() {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('cosmos:loaded', show);
      for (const link of links) link.removeEventListener('click', onClick);
      observer?.disconnect();
      timeline?.kill();
    },
  };
}
