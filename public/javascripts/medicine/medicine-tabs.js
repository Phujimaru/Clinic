(() => {
  const tabsRoot = document.querySelector('[data-tabs]');
  if (!tabsRoot) return;

  const tabs = Array.from(tabsRoot.querySelectorAll('[data-tab-target]'));
  const panels = Array.from(document.querySelectorAll('[data-tab-panel]'));
  const initialTab = window.__initialTab || 'dashboard';

  const setActiveTab = (tabName) => {
    tabs.forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.tabTarget === tabName);
    });

    panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.tabPanel === tabName);
    });
  };

  tabsRoot.addEventListener('click', (event) => {
    const target = event.target.closest('[data-tab-target]');
    if (!target) return;
    setActiveTab(target.dataset.tabTarget);
  });

  setActiveTab(initialTab);
})();
