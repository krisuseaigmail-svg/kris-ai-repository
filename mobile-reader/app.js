
const drawer = document.getElementById('drawer');
const mask = document.getElementById('mask');
const open = () => { if(!drawer) return; drawer.hidden=false; mask.hidden=false; };
const close = () => { if(!drawer) return; drawer.hidden=true; mask.hidden=true; };
document.getElementById('menuBtn')?.addEventListener('click', open);
document.getElementById('closeBtn')?.addEventListener('click', close);
mask?.addEventListener('click', close);
