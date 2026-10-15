// IE cannot execute the application's module bundle. Keep support reachable.
if (document.documentMode) {
  window.location.replace('/legacy.html');
}
