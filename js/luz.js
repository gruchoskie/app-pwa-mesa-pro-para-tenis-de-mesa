// Luz ambiente: o visual acompanha o horário do aparelho.
(() => {
  const periodoDe = (hora) => (hora >= 5 && hora < 8 ? 'amanhecer' : hora >= 8 && hora < 17 ? 'dia' : hora >= 17 && hora < 19 ? 'entardecer' : 'noite');
  const COR_DO_TOPO = { amanhecer: '#5a3a52', dia: '#0b3b36', entardecer: '#4a2c4f', noite: '#07121f' };
  function acender() {
    const periodo = periodoDe(new Date().getHours());
    document.documentElement.dataset.periodo = periodo;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_DO_TOPO[periodo]);
  }
  acender();
  setInterval(acender, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) acender(); });
})();
