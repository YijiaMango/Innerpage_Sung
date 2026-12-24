(() => {
  const link = document.getElementById('brand-home');
  if (!link) return;
  const underProject = /\/sung(\/|$)/.test(location.pathname);
  link.href = underProject ? '../' : 'https://yijiamango.github.io/Innerpage_Sung/';
})();
