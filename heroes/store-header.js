(() => {
  const header = document.querySelector('[data-store-header]');
  const campaign = document.querySelector('[data-campaign]');
  if (!header || !campaign) return;

  function updateHeader() {
    header.classList.toggle('over-paper', campaign.getBoundingClientRect().bottom <= header.offsetHeight);
  }

  function observeCampaign() {
    const height = header.offsetHeight;
    const observer = new IntersectionObserver(updateHeader, {
      rootMargin: '-' + height + 'px 0px 0px',
      threshold: 0
    });
    observer.observe(campaign);
    return observer;
  }

  updateHeader();
  if ('IntersectionObserver' in window) {
    let observer = observeCampaign();
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        observer.disconnect();
        observer = observeCampaign();
        updateHeader();
      }).observe(header);
    }
  } else {
    window.addEventListener('scroll', updateHeader, {passive: true});
  }
})();
