// Load animations only near the viewport; pause them while out of view.
(() => {
  const videos = [...document.querySelectorAll('video[data-lazy-video]')];
  function load(video) {
    if (video.dataset.loaded) return;
    video.querySelectorAll('source[data-src]').forEach(source => { source.src = source.dataset.src; });
    video.dataset.loaded = 'true';
    video.load();
  }
  function play(video) {
    const result = video.play();
    if (result && result.catch) result.catch(() => {});
  }
  if (!('IntersectionObserver' in window)) {
    videos.forEach(video => { load(video); play(video); });
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target: video, isIntersecting }) => {
      if (isIntersecting) { load(video); play(video); }
      else video.pause();
    });
  }, { rootMargin: '200px 0px' });
  videos.forEach(video => observer.observe(video));
})();
