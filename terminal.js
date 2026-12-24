(() => {
  const terminal=document.querySelector('.terminal');
  if(!terminal)return;
  const items=[...terminal.querySelectorAll('[data-step]')];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  try{if(sessionStorage.getItem('portfolioBooted'))return;sessionStorage.setItem('portfolioBooted','1')}catch{}
  terminal.classList.add('booting');
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const run=async()=>{
    for(const item of items){
      item.classList.add('active-step');
      const type=item.querySelector('[data-type]');
      if(type){
        const text=type.textContent;
        type.textContent='';
        type.classList.add('typing');
        for(const char of text){type.textContent+=char;await wait(23);}
        type.classList.remove('typing');
      }
      item.classList.add('done-step');
      await wait(135);
    }
    terminal.classList.remove('booting');
  };
  run();
})();
