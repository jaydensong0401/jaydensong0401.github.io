(() => {
  const tabs = [...document.querySelectorAll('.role-tabs a')];
  const tabList = document.querySelector('.role-tabs');
  const panelFor = tab => document.getElementById(tab.hash.slice(1));
  tabList.setAttribute('role', 'tablist');
  tabs.forEach(tab => {
    const panel = panelFor(tab);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
  });
  function selectTab(selected, updateAddress) {
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panelFor(tab).hidden = !active;
    });
    if (updateAddress && location.hash !== selected.hash) {
      history.pushState(null, '', selected.hash);
    }
  }
  function syncWithAddress() {
    const tab = tabs.find(item => item.hash === location.hash);
    if (tab) selectTab(tab, false);
    else if (!location.hash) selectTab(tabs[0], false);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectTab(tab, true);
    });
    tab.addEventListener('keydown', event => {
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      const next = tabs[destinations[event.key]];
      selectTab(next, true);
      next.focus();
    });
  });
  selectTab(tabs[0], false);
  syncWithAddress();
  window.addEventListener('hashchange', syncWithAddress);

  const dialog = document.querySelector('.viewer');
  const preview = dialog.querySelector('img');
  const caption = dialog.querySelector('p');
  const close = dialog.querySelector('.viewer-close');
  const sizeToggle = dialog.querySelector('.size-toggle');
  const viewport = dialog.querySelector('.viewer-body');
  let opener;
  document.querySelectorAll('[data-shot]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      preview.src = button.dataset.shot;
      preview.alt = button.dataset.caption;
      preview.classList.toggle('portrait-proof', !button.classList.contains('admin-shot'));
      caption.textContent = button.dataset.caption;
      dialog.showModal();
      viewport.classList.remove('is-original');
      sizeToggle.setAttribute('aria-pressed', 'false');
      sizeToggle.textContent = '원본 크기';
      viewport.scrollTo(0, 0);
      close.focus();
    });
  });
  sizeToggle.addEventListener('click', () => {
    const original = viewport.classList.toggle('is-original');
    sizeToggle.setAttribute('aria-pressed', String(original));
    sizeToggle.textContent = original ? '화면에 맞춤' : '원본 크기';
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    preview.removeAttribute('src');
    opener?.focus({preventScroll: true});
  });
})();
