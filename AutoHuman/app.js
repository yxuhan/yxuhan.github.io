'use strict';
(() => {
  const subjects = window.AUTOHUMAN_SUBJECTS;
  const subjectList = document.getElementById('subjects');
  const viewList = document.getElementById('views');
  const comparison = document.getElementById('comparison');
  const slider = document.getElementById('comparison-slider');
  const captured = document.getElementById('captured-image');
  const render = document.getElementById('render-image');
  const portraitToggle = document.getElementById('portrait-toggle');
  const renderLabel = document.getElementById('render-label');
  const loading = document.getElementById('loading-state');
  let selectedSubject = 0;
  let selectedView = 0;
  let request = 0;
  const imageCache = new Map();

  function preload(source) {
    if (!imageCache.has(source)) {
      const image = new Image();
      const promise = new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => { imageCache.delete(source); reject(new Error('Image unavailable')); };
      });
      image.src = source;
      imageCache.set(source, promise);
    }
    return imageCache.get(source);
  }

  function setSplit(value) {
    slider.value = String(value);
    comparison.style.setProperty('--split', `${value}%`);
    slider.setAttribute('aria-valuetext', `${Math.round(value)}% captured image, ${Math.round(100 - value)}% MetaHuman rendering`);
  }
  slider.addEventListener('input', () => setSplit(Number(slider.value)));
  // Map the full square to the reveal value, independent of native range thumb sizing.
  function revealAt(event) {
    const bounds = comparison.getBoundingClientRect();
    setSplit(Math.min(100, Math.max(0, (event.clientX - bounds.left) / bounds.width * 100)));
  }
  slider.addEventListener('pointerdown', event => {
    event.preventDefault();
    slider.focus({preventScroll: true});
    slider.setPointerCapture(event.pointerId);
    revealAt(event);
  });
  slider.addEventListener('pointermove', event => {
    if (slider.hasPointerCapture(event.pointerId)) revealAt(event);
  });
  slider.addEventListener('pointerup', event => {
    if (slider.hasPointerCapture(event.pointerId)) slider.releasePointerCapture(event.pointerId);
  });
  slider.addEventListener('dblclick', () => setSplit(50));

  async function selectView(index, resetSplit = true) {
    selectedView = index;
    const token = ++request;
    const subject = subjects[selectedSubject];
    const view = subject.views[index];
    const portrait = portraitToggle.checked;
    const renderSource = portrait ? view.portrait : view.metahuman;
    renderLabel.textContent = portrait ? 'MetaHuman · Portrait' : 'MetaHuman · Base Color';
    viewList.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    document.getElementById('view-count').textContent = `${index + 1} / ${subject.views.length}`;
    loading.textContent = 'Loading comparison…';
    loading.hidden = false;
    comparison.setAttribute('aria-busy', 'true');
    slider.disabled = true;
    if (resetSplit) setSplit(50);
    try {
      await Promise.all([preload(view.captured), preload(renderSource)]);
      if (token !== request) return;
      // Update both layers together so a fast selection cannot mix subjects or views.
      captured.src = view.captured;
      captured.alt = `${subject.id}, ${view.label}: captured image`;
      render.src = renderSource;
      render.alt = `${subject.id}, ${view.label}: MetaHuman ${portrait ? 'Portrait lighting' : 'Base Color'} rendering`;
      loading.hidden = true;
      slider.disabled = false;
      comparison.setAttribute('aria-busy', 'false');
      const next = subject.views[(index + 1) % subject.views.length];
      preload(next.captured).catch(() => {});
      preload(portrait ? next.portrait : next.metahuman).catch(() => {});
    } catch (error) {
      if (token !== request) return;
      loading.textContent = 'The comparison could not be loaded. Select a view to try again.';
      comparison.setAttribute('aria-busy', 'false');
    }
  }

  portraitToggle.addEventListener('change', () => selectView(selectedView, false));

  function imageButton(source, label, accessibleName, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', accessibleName);
    button.setAttribute('aria-pressed', 'false');
    const image = document.createElement('img');
    image.alt = '';
    image.width = 192;
    image.height = 192;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = source;
    image.draggable = false;
    const text = document.createElement('span');
    text.textContent = label;
    button.append(image, text);
    button.addEventListener('click', onClick);
    return button;
  }

  function selectSubject(index) {
    selectedSubject = index;
    subjectList.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    viewList.replaceChildren();
    subjects[index].views.forEach((view, i) => {
      const button = imageButton(view.thumbnail, view.label, `Select ${view.label} for ${subjects[index].id}`, () => selectView(i));
      button.className = 'view-button';
      viewList.append(button);
    });
    selectView(0);
  }

  if (!Array.isArray(subjects) || subjects.length !== 8 || subjects.some(s => s.views.length !== 8)) {
    loading.textContent = 'The comparison data could not be loaded. Please refresh the page.';
    return;
  }
  subjects.forEach((subject, index) => {
    const button = imageButton(subject.views[0].thumbnail, subject.id, `Select subject ${subject.id}`, () => selectSubject(index));
    button.className = 'subject-button';
    subjectList.append(button);
  });
  selectSubject(0);
})();
