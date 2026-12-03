(() => {
  'use strict';

  function hasGsap() {
    return typeof window.gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  if (hasGsap() && document.documentElement?.classList) {
    document.documentElement.classList.add('has-gsap');
  }

  function animateViewEnter(viewEl) {
    if (!viewEl || !hasGsap()) return;
    window.gsap.killTweensOf(viewEl);
    window.gsap.fromTo(
      viewEl,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function animateCardsStagger(containerEl, selector = '.item-card, .collection-card, .template-tile') {
    if (!containerEl || !hasGsap()) return;
    const els = containerEl.querySelectorAll(selector);
    if (!els.length) return;
    window.gsap.killTweensOf(els);
    window.gsap.fromTo(
      els,
      { opacity: 0, y: 18, scale: 0.94 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.36,
        stagger: 0.04,
        ease: 'back.out(1.35)',
        clearProps: 'transform,opacity'
      }
    );
  }

  function animateModalOpen(dialogEl) {
    if (!dialogEl || !hasGsap()) return;
    window.gsap.killTweensOf(dialogEl);
    window.gsap.fromTo(
      dialogEl,
      { opacity: 0, y: 24, scale: 0.92 },
      { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'back.out(1.45)', clearProps: 'transform,opacity' }
    );
  }

  function animateDummyPop(containerEl) {
    if (!containerEl) return;
    const target = containerEl.querySelector('svg') || containerEl;
    if (hasGsap()) {
      window.gsap.killTweensOf(target);
      window.gsap.fromTo(
        target,
        { scale: 0.91, opacity: 0.65 },
        { scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }
      );
    } else {
      containerEl.classList.remove('dummy-animate');
      void containerEl.offsetWidth;
      containerEl.classList.add('dummy-animate');
    }
  }

  function animateStudioPulse(el) {
    if (!el) return;
    if (hasGsap()) {
      window.gsap.fromTo(
        el,
        { scale: 0.975 },
        { scale: 1, duration: 0.24, ease: 'power2.out' }
      );
    }
  }

  function animateStatValue(el, nextValue) {
    if (!el) return;
    if (!hasGsap() || typeof nextValue !== 'number') {
      el.textContent = String(nextValue);
      return;
    }
    const prev = Number(el.dataset.prevVal ?? 0);
    el.dataset.prevVal = String(nextValue);
    if (prev === nextValue) {
      el.textContent = String(nextValue);
      return;
    }
    const counter = { val: prev };
    window.gsap.to(counter, {
      val: nextValue,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = String(Math.round(counter.val));
      }
    });
  }

  function animateStatCards() {
    if (!hasGsap()) return;
    const cards = document.querySelectorAll('.stat-card');
    if (!cards.length) return;
    window.gsap.fromTo(
      cards,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function animateToast(toastEl, show) {
    if (!toastEl || !hasGsap()) return;
    window.gsap.killTweensOf(toastEl);
    if (show) {
      window.gsap.fromTo(
        toastEl,
        { opacity: 0, xPercent: -50, y: 18, scale: 0.95 },
        { opacity: 1, xPercent: -50, y: 0, scale: 1, duration: 0.26, ease: 'back.out(1.5)' }
      );
    } else {
      window.gsap.to(toastEl, {
        opacity: 0,
        xPercent: -50,
        y: 12,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: () => window.gsap.set(toastEl, { clearProps: 'all' })
      });
    }
  }

  window.VestIQAnim = {
    animateViewEnter,
    animateCardsStagger,
    animateModalOpen,
    animateDummyPop,
    animateStudioPulse,
    animateStatValue,
    animateStatCards,
    animateToast
  };
})();
