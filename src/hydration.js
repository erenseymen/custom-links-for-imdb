// Runs in the page's own world, where React's properties on DOM nodes are visible.
// Tells content.js once React has hydrated the page; after that, adding normal elements is safe.
(() => {
  const HYDRATED = 'data-imdb-top-info-hydrated';
  const started = Date.now();
  const check = () => {
    const root = document.getElementById('__next');
    const key = root && Object.keys(root).find((k) => k.startsWith('__reactContainer$'));
    if (key && root[key].stateNode?.current?.memoizedState?.isDehydrated === false) {
      document.documentElement.setAttribute(HYDRATED, '');
      document.dispatchEvent(new Event(HYDRATED));
    } else if (Date.now() - started < 60000) {
      setTimeout(check, 100);
    }
  };
  check();
})();
