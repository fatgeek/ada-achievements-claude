// Card-to-detail motion inspired by https://21st.dev/@patrick-xin/components/morphing-dialog.
// Native dialog keeps the focus boundary and background inertness in the browser.
export function initBadgeDetails({catalog, points, imageSrc}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'badge-detail';
  dialog.setAttribute('aria-labelledby', 'badge-detail-title');
  dialog.setAttribute('aria-describedby', 'badge-detail-description');
  dialog.innerHTML = `<button class="badge-detail__close" type="button" autofocus><span>Close</span><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m4 4 10 10M14 4 4 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <div class="badge-detail__body"><img class="badge-detail__image" width="512" height="512" alt="" draggable="false">
      <div class="badge-detail__copy"><h2 id="badge-detail-title"></h2><p class="badge-detail__meta"></p><p id="badge-detail-description"></p></div></div>`;
  document.body.append(dialog);
  const image = dialog.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let opener, motion, closing = false, selection = 0;

  const origin = () => {
    const card = dialog.getBoundingClientRect(), target = image.getBoundingClientRect();
    const start = opener.querySelector('img').getBoundingClientRect();
    dialog.style.transformOrigin = `${target.x + target.width / 2 - card.x}px ${target.y + target.height / 2 - card.y}px`;
    return `translate(${start.x + start.width / 2 - target.x - target.width / 2}px, ${start.y + start.height / 2 - target.y - target.height / 2}px) scale(${start.width / target.width}) rotate(-5deg)`;
  };

  const close = () => {
    if (!dialog.open || closing) return;
    closing = true;
    const style = getComputedStyle(dialog);
    const from = {transform: style.transform, opacity: style.opacity};
    motion?.cancel();
    const finish = () => {
      dialog.close();
      motion?.cancel();
      delete dialog.dataset.closing;
      opener?.focus({preventScroll: true});
      opener = null;
      closing = false;
    };
    if (reduced.matches || !opener?.isConnected) return finish();
    dialog.dataset.closing = 'true';
    motion = dialog.animate([from, {transform: origin(), opacity: 0}], {
      duration: 180, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards',
    });
    motion.finished.catch(() => {}).then(finish);
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-award-id]');
    if (!button || dialog.open) return;
    const row = catalog.find(r => r.id === button.dataset.awardId);
    const style = button.dataset.awardStyle;
    if (!row || !['aura', 'ring'].includes(style)) return;
    opener = button;
    image.src = button.querySelector('img').currentSrc || button.querySelector('img').src;
    image.alt = `${row.title}, ${style} badge`;
    dialog.dataset.tier = row.tier;
    dialog.querySelector('h2').textContent = row.title;
    dialog.querySelector('.badge-detail__meta').textContent = `${row.tier} · ${points[row.tier]} points`;
    dialog.querySelector('#badge-detail-description').textContent = row.blurb;
    dialog.showModal();
    // Show the cached thumbnail immediately, then sharpen it without changing geometry.
    const detail = new Image(), selected = ++selection;
    detail.onload = () => { if (dialog.open && selection === selected) image.src = detail.src; };
    detail.src = imageSrc(row.id, style);
    if (!reduced.matches) {
      motion = dialog.animate([
        {transform: origin(), opacity: 0.15},
        {transform: 'scale(1.025) rotate(.6deg)', opacity: 1, offset: .78},
        {transform: 'none', opacity: 1},
      ], {duration: 420, easing: 'cubic-bezier(.16,1,.3,1)'});
    }
  });
  dialog.querySelector('button').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('pointerdown', event => {
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) close();
  });
}
