// JAGABOS — Main Application Router & Shell Controller
(() => {
  const ROUTES = {
    dashboard: { view: () => window.BOSViews.dashboard, title: 'Ringkasan Keuangan BOS' },
    catat: { view: () => window.BOSViews.catat, title: 'Catat Cepat Transaksi' },
    usulan: { view: () => ({ render: (root) => window.BOSViews.laporan.renderUsulanStandalone(root) }), title: 'Formulir Usulan Kebutuhan' },
    'hasil-usulan': { view: () => window.BOSViews.hasilUsulan, title: 'Hasil Usulan Kebutuhan' },
    transaksi: { view: () => window.BOSViews.transaksi, title: 'Transaksi Kas (Debit & Kredit)' },
    'hutang-piutang': { view: () => window.BOSViews.hutang, title: 'Hutang & Piutang Sekolah' },
    anggaran: { view: () => window.BOSViews.anggaran, title: 'Anggaran RKAS' },
    laporan: { view: () => window.BOSViews.laporan, title: 'Laporan & SPJ' },
    pengaturan: { view: () => window.BOSViews.pengaturan, title: 'Pengaturan Sekolah' },
  };

  let currentRoute = 'dashboard';

  function parseRoute() {
    const pathClean = location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (pathClean === 'catat') return 'catat';
    if (pathClean === 'usulan') return 'usulan';
    if (pathClean === 'hasil-usulan') return 'hasil-usulan';
    const raw = (location.hash || '#dashboard').replace(/^#/, '').split('?')[0];
    return ROUTES[raw] ? raw : 'dashboard';
  }

  function navigateTo(route) {
    if (route === 'catat') {
      history.pushState({}, '', '/catat');
    } else if (route === 'usulan') {
      history.pushState({}, '', '/usulan');
    } else if (route === 'hasil-usulan') {
      history.pushState({}, '', '/hasil-usulan');
    } else {
      history.pushState({}, '', `/#${route}`);
    }
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateShellChrome() {
    const state = window.BOSStore.getState();
    const debtSum = window.BOSStore.getDebtSummary();

    const shortEl = document.getElementById('sidebar-school-short');
    const nameEl = document.getElementById('scope-school-name');
    const npsnEl = document.getElementById('scope-npsn');
    const stuEl = document.getElementById('scope-students');
    const yearEl = document.getElementById('topbar-year-tag');
    const treasEl = document.getElementById('sidebar-treasurer');
    const badgeEl = document.getElementById('nav-overdue-count');

    if (shortEl) shortEl.textContent = state.school.shortName;
    if (nameEl) nameEl.textContent = state.school.name;
    if (npsnEl) npsnEl.textContent = state.school.npsn ? `NPSN ${state.school.npsn}` : 'NPSN —';
    if (stuEl) stuEl.textContent = `${state.school.students} siswa`;
    if (yearEl) yearEl.textContent = `TA ${state.school.fiscalYear} · BOSP Reguler`;
    if (treasEl) treasEl.textContent = state.school.treasurer || 'Bendahara BOS';

    if (badgeEl) {
      if (debtSum.overdueCount > 0) {
        badgeEl.textContent = String(debtSum.overdueCount);
        badgeEl.hidden = false;
        badgeEl.title = `${debtSum.overdueCount} tagihan lewat jatuh tempo`;
      } else {
        badgeEl.hidden = true;
      }
    }

    document.querySelectorAll('.nav-item[data-route]').forEach((link) => {
      const active = link.dataset.route === currentRoute;
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function renderCurrentView() {
    currentRoute = parseRoute();
    const root = document.getElementById('view-root');
    if (!root) return;
    document.body.dataset.page = currentRoute;
    updateShellChrome();
    const entry = ROUTES[currentRoute];
    document.title = `${entry.title} — JAGABOS`;
    entry.view().render(root);
  }

  function closeMobileSidebar() {
    const sb = document.getElementById('sidebar');
    const btn = document.getElementById('menu-toggle');
    sb?.classList.remove('open');
    btn?.setAttribute('aria-expanded', 'false');
  }

  function init() {
    window.BOSModals.init();

    // Mobile drawer controls
    const toggleBtn = document.getElementById('menu-toggle');
    const closeBtn = document.getElementById('menu-close');
    const sidebar = document.getElementById('sidebar');

    toggleBtn?.addEventListener('click', () => {
      const open = !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    });
    closeBtn?.addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('.nav-item[data-route]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        closeMobileSidebar();
        navigateTo(link.dataset.route);
      });
    });

    // Global intercept for internal hash links when currently on /catat
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-route')) return;
      const target = a.getAttribute('href').slice(1);
      if (ROUTES[target] && location.pathname !== '/') {
        e.preventDefault();
        navigateTo(target);
      }
    });

    // Global "+ Catat Transaksi" topbar CTA
    document.getElementById('topbar-add-tx')?.addEventListener('click', () => {
      window.BOSModals.openTransactionModal(null, 'kredit');
    });

    // Global Search input: submits or filters straight into Transaksi Kas
    const globalSearch = document.getElementById('global-search-input');
    globalSearch?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        window.BOSViews.transaksi.setSearchQuery(globalSearch.value);
        if (currentRoute !== 'transaksi') {
          location.hash = '#transaksi';
        } else {
          renderCurrentView();
        }
      }
    });
    globalSearch?.addEventListener('input', () => {
      window.BOSViews.transaksi.setSearchQuery(globalSearch.value);
      if (currentRoute === 'transaksi') renderCurrentView();
    });

    // Press "/" anywhere outside inputs to focus global search
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
        e.preventDefault();
        globalSearch?.focus();
      }
    });

    window.addEventListener('hashchange', () => {
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    window.addEventListener('popstate', () => {
      renderCurrentView();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });

    window.BOSStore.subscribe(() => {
      renderCurrentView();
    });

    renderCurrentView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
