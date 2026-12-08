// Pinta el fondo del tema guardado antes de que cargue la app (evita un destello blanco).
try {
  var th = localStorage.getItem('migrid:theme');
  if (th) document.documentElement.dataset.theme = th;
} catch (e) {}
