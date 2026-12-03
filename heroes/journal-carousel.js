(() => {
  const rail = document.querySelector('#journal-photos');
  const controls = document.querySelector('.journal-controls');
  if (!rail || !controls) return;
  const originals = Array.from(rail.children);
  const count = originals.length;
  if (count < 2) return;
  originals.forEach((slide, i) => slide.dataset.shot = i);

  function copies() {
    return originals.map(slide => {
      const copy = slide.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      return copy;
    });
  }
  rail.prepend(...copies());
  rail.append(...copies());
  const slides = Array.from(rail.children);
  const dots = controls.querySelectorAll('i');
  const status = controls.querySelector('[aria-live]');
  const [prev, next] = controls.querySelectorAll('button');
  let current = 0;
  let timer;
  function centre(i) {
    const bounds = slides[i].getBoundingClientRect();
    return rail.scrollLeft + bounds.left - rail.getBoundingClientRect().left + (bounds.width - rail.clientWidth) / 2;
  }
  function go(i, animate) {
    const smooth = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollTo({left:centre(i), behavior:smooth ? 'smooth' : 'instant'});
  }
  function nearest() {
    return slides.reduce((best, _, i) => Math.abs(centre(i)-rail.scrollLeft) < Math.abs(centre(best)-rail.scrollLeft) ? i : best, count);
  }
  function settle() {
    const i = nearest();
    current = i % count;
    if (i !== count + current) go(count + current, false);
    dots.forEach((dot, j) => dot.classList.toggle('active', current === j));
    const label = originals[current].querySelector('figcaption').textContent.trim();
    const message = label + ', photo ' + (current + 1) + ' of ' + count;
    if (status.textContent !== message) status.textContent = message;
  }
  function step(direction) {
    go(Math.max(0, Math.min(slides.length - 1, nearest() + direction)), true);
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Home') go(count, true);
    else if (e.key === 'End') go(2 * count - 1, true);
    else return;
    e.preventDefault();
  });
  rail.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(settle, 120);
  }, {passive:true});
  new ResizeObserver(() => go(count + current, false)).observe(rail);
  go(count, false);
  settle();
  controls.hidden = false;
})();
