// Pinta el tema, el ícono y el título guardados antes de que cargue la app (sin destellos).
try {
  var th = localStorage.getItem('tessera:theme');
  if (th) document.documentElement.dataset.theme = th;
  var vars = localStorage.getItem('tessera:themeVars');
  if (th === 'custom' && vars) document.documentElement.setAttribute('style', vars);
  var bg = localStorage.getItem('tessera:ground');
  if (bg) document.documentElement.style.background = bg;
  var ico = localStorage.getItem('tessera:favicon');
  if (ico) document.querySelector('link[rel~="icon"]').href = ico;
  var title = localStorage.getItem('tessera:title');
  if (title) document.title = title;
} catch (e) {}
