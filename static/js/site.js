/* Scaling Laws for Video JEPA: scroll effects, videos, equations and citation. */
(function () {
  'use strict';

  if (!('IntersectionObserver' in window) || !window.matchMedia) return;
  var videos = document.querySelectorAll('.diagram-video');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Start once as the viewer reaches the figure. Native controls own playback after that.
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.intersectionRatio < 0.3) return;
      var video = entry.target;
      observer.unobserve(video);
      if (!reducedMotion.matches && !video.currentTime && video.paused) {
        video.play().catch(function () {}); // Browser autoplay settings may require a click.
      }
    });
  }, { threshold: 0.3 });
  videos.forEach(function (video) { observer.observe(video); });

  if (reducedMotion.matches) return;
  var opening = Array.from(document.querySelectorAll('.masthead > *, #figure3 img, #figure3 figcaption'));
  var openingQueue = Promise.resolve();
  var nextOpeningStep = 0;

  function waitForQuarter(animation) {
    var timing = animation.effect.getTiming();
    var quarter = timing.delay + timing.duration / 4;
    return new Promise(function (resolve) {
      function checkProgress() {
        if (animation.playState === 'idle' || animation.currentTime >= quarter) {
          resolve();
          return;
        }
        window.requestAnimationFrame(checkProgress);
      }
      window.requestAnimationFrame(checkProgress);
    });
  }

  function queueOpening(lastIndex) {
    // Keep the opening in order when the first figure takes time to load.
    opening.slice(nextOpeningStep, lastIndex + 1).forEach(function (step) {
      var imageReady;
      if (step instanceof HTMLImageElement && typeof step.decode === 'function') {
        imageReady = step.decode().catch(function () {});
      }
      openingQueue = openingQueue.then(function () { return imageReady; }).then(function () {
        step.classList.add('is-revealed');
        var animation = step.getAnimations && step.getAnimations()[0];
        if (!animation || step === opening[opening.length - 1]) return;
        return waitForQuarter(animation);
      });
    });
    nextOpeningStep = Math.max(nextOpeningStep, lastIndex + 1);
  }

  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var target = entry.target;
      reveal.unobserve(target);
      var openingIndex = opening.indexOf(target);
      if (openingIndex >= 0) {
        queueOpening(openingIndex);
        return;
      }
      if (target instanceof HTMLImageElement && !target.complete) {
        // Observe again when a lazy image is ready to be seen.
        var observeImage = function () { reveal.observe(target); };
        target.addEventListener('load', observeImage, { once: true });
        target.addEventListener('error', observeImage, { once: true });
        return;
      }
      target.classList.add('is-revealed');
    });
  }, { rootMargin: '0px 0px -16px 0px' });
  var components = document.querySelectorAll(
    '.masthead > *, .article > :not(.masthead, figure), .article figure :is(img, video, figcaption)'
  );
  components.forEach(function (component) {
    var bounds = component.getBoundingClientRect();
    if (opening.includes(component)) {
      component.classList.add('opening-reveal');
    } else if (bounds.top < window.innerHeight && bounds.bottom > 0) {
      component.classList.add('intro-reveal');
    }
    component.classList.add('reveal');
    reveal.observe(component);
  });
})();

(function () {
  'use strict';

  /* ---------- 1. Equations ---------- */
  function renderEquations() {
    if (typeof renderMathInElement !== 'function') return;
    renderMathInElement(document.body, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }
      ],
      throwOnError: false
    });
  }
  if (typeof renderMathInElement === 'function') renderEquations();
  else document.addEventListener('DOMContentLoaded', renderEquations, { once: true });

  /* ---------- 2. Copy BibTeX ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = document.querySelector(b.getAttribute('data-copy')).textContent;
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done);
      else {
        var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
        ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove();
      }
    });
  });
})();
