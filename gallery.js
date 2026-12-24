(() => {
const dialog=document.querySelector('#lightbox');if(!dialog)return;
const img=dialog.querySelector('img'),close=dialog.querySelector('#close-lightbox');let previous=null;
function hide(){dialog.classList.remove('open');document.body.style.overflow='';previous?.focus();}
document.querySelectorAll('.gallery-img').forEach(button=>button.addEventListener('click',()=>{previous=button;const source=button.querySelector('img');img.src=source.src;img.alt=source.alt;dialog.classList.add('open');document.body.style.overflow='hidden';close.focus();}));
dialog.addEventListener('click',e=>{if(e.target!==img)hide();});close.addEventListener('click',hide);window.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('open'))hide();});
})();
