import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Sets up Lenis smooth scrolling, GSAP ScrollTrigger reveals,
 * hero entrance animations, and scroll-aware navbar behavior.
 */
export function useJobNestAnimations() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // 1. Lenis smooth scrolling
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const rafCallback = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);

    // 2. Scroll-aware navbar + progress bar
    const navbarWrapper = document.querySelector('.navbar-wrapper');
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, currentScrollY / docHeight)) : 0;

      if (navbarWrapper) {
        navbarWrapper.style.setProperty('--scroll-progress', `${progress * 100}%`);
        navbarWrapper.classList.remove('navbar-hidden');
        if (currentScrollY > 24) {
          navbarWrapper.classList.add('navbar-scrolled');
        } else {
          navbarWrapper.classList.remove('navbar-scrolled');
        }
      }
      lastScrollY = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    // 3. GSAP Context for clean React 19 cleanup
    // Skip below-the-fold opacity:0 reveals on mobile so sections are never stuck hidden
    const isMobile = window.innerWidth <= 768;
    const ctx = gsap.context(() => {
      if (isMobile) return;
      const has = (sel) => document.querySelectorAll(sel).length > 0;

      // Hero entrance timeline (only animate elements currently mounted)
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.25 });
      if (has('.hero-badge')) heroTl.from('.hero-badge', { y: 18, opacity: 0, duration: 0.55 });
      if (has('.hero-title')) heroTl.from('.hero-title', { y: 24, opacity: 0, duration: 0.65 }, '-=0.35');
      if (has('.hero-description')) heroTl.from('.hero-description', { y: 18, opacity: 0, duration: 0.55 }, '-=0.4');
      if (has('.search-bar')) heroTl.from('.search-bar', { y: 20, opacity: 0, scale: 0.98, duration: 0.6 }, '-=0.35');
      if (has('.popular-searches')) heroTl.from('.popular-searches', { y: 14, opacity: 0, duration: 0.5 }, '-=0.35');
      if (has('.hero-person-img')) heroTl.from('.hero-person-img', { y: 28, opacity: 0, scale: 0.96, duration: 0.75 }, '-=0.55');
      if (has('.float-card')) {
        heroTl.from(
          '.float-card',
          {
            y: 20,
            opacity: 0,
            scale: 0.92,
            duration: 0.55,
            stagger: 0.12,
          },
          '-=0.45'
        );
      }

      // Gentle continuous float on hero floating badges (if present)
      if (has('.float-card-opportunity')) {
        gsap.to('.float-card-opportunity', {
          y: -8,
          duration: 2.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
      if (has('.float-card-submitted')) {
        gsap.to('.float-card-submitted', {
          y: 7,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.4,
        });
      }
      if (has('.float-card-career')) {
        gsap.to('.float-card-career', {
          y: -6,
          duration: 3.0,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.8,
        });
      }

      // Trusted companies bar reveal
      if (has('.trusted-section')) {
        gsap.from('.trusted-section', {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.trusted-section',
            start: 'top 88%',
            once: true,
          },
        });
      }

      // Choose Your Path cards
      if (has('.path-header')) {
        gsap.from('.path-header', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.path-section',
            start: 'top 85%',
            once: true,
          },
        });
      }

      if (has('.path-card')) {
        gsap.from('.path-card', {
          y: 32,
          opacity: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.path-cards-grid',
            start: 'top 85%',
            once: true,
          },
        });
      }

      // Trending / Popular Searches section
      if (has('.trending-intro')) {
        gsap.from('.trending-intro', {
          x: -24,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.trending-section',
            start: 'top 82%',
            once: true,
          },
        });
      }

      if (has('.trending-card')) {
        gsap.from('.trending-card', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.trending-section',
            start: 'top 80%',
            once: true,
          },
        });
      }

      // Why JobNest comparison
      if (has('.why-header')) {
        gsap.from('.why-header', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.why-section',
            start: 'top 85%',
            once: true,
          },
        });
      }

      if (has('.why-col')) {
        gsap.from('.why-col', {
          y: 30,
          opacity: 0,
          duration: 0.7,
          stagger: 0.18,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.why-comparison',
            start: 'top 82%',
            once: true,
          },
        });
      }

      // Mobile App Showcase
      if (has('.app-content')) {
        gsap.from('.app-content', {
          x: -24,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.app-section',
            start: 'top 82%',
            once: true,
          },
        });
      }

      if (has('.app-mockup-wrap')) {
        gsap.from('.app-mockup-wrap', {
          y: 32,
          opacity: 0,
          scale: 0.96,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.app-section',
            start: 'top 82%',
            once: true,
          },
        });
      }

      // Tech Companies Bubbles
      if (has('.tech-connect-section')) {
        gsap.from('.tech-connect-section', {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.tech-connect-section',
            start: 'top 85%',
            once: true,
          },
        });
      }

      // Explore Jobs Directory
      if (has('.explore-section')) {
        gsap.from('.explore-section', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.explore-section',
            start: 'top 86%',
            once: true,
          },
        });
      }
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      gsap.ticker.remove(rafCallback);
      lenis.destroy();
      ctx.revert();
    };
  }, []);
}
