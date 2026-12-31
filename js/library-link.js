function syncLibraryTheme(){
  const d=document.getElementById('lib-frame').contentDocument;
  if(d&&d.documentElement) d.documentElement.dataset.theme=document.documentElement.getAttribute('data-theme')||'dark';
}
function openLibrary(){
  const f=document.getElementById('lib-frame');
  if(f.getAttribute('src')) return;
  f.onload=syncLibraryTheme;
  f.src='pages/library.html';
}
new MutationObserver(syncLibraryTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
