/* Runs before anything is drawn, so nothing flashes on screen.
   (Everything else that moves is in script.js.) */
(() => {
  const page = document.documentElement;
  /* "anim" switches on the fade-ins. People who ask their device for less motion don't get it. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) page.classList.add('anim');
  try {
    /* the loading scribble plays when someone first opens the site, not again as they move around in it */
    if (sessionStorage.getItem('seen-loader')) page.classList.add('skip-loader');
    sessionStorage.setItem('seen-loader', '1');
    /* Coming from another page of the site? Show a copy of that page (saved by script.js,
       section 9) while this one gets ready, so there is never an empty screen. */
    const was = JSON.parse(sessionStorage.getItem('page-was'));
    sessionStorage.removeItem('page-was');
    if (was && was.path !== location.pathname && Date.now() - was.at < 10000 && page.classList.contains('anim')) {
      window.pageWas = was;
      page.classList.add('arriving');
      const ghost = document.createElement('div');
      ghost.className = 'ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.style.width = `${was.width}px`;
      ghost.innerHTML = was.html;
      /* the star cursor carries on too, and follows the mouse until script.js takes over */
      if (was.mouse) {
        page.classList.add('has-cursor');
        ghost.insertAdjacentHTML('beforeend', `<div class="cursor on ${was.big ? 'hover' : ''}"><img class="cursor-star" src="images/cursor.svg" alt=""></div>`);
        const star = ghost.lastElementChild;
        const follow = () => { star.style.translate = `${was.mouse[0]}px ${was.mouse[1]}px`; };
        follow();
        document.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'mouse' && star.isConnected) { was.mouse = [e.clientX, e.clientY]; follow(); }
        });
      }
      page.append(ghost);
      ghost.scrollTop = was.scroll;
      setTimeout(() => { ghost.remove(); page.classList.remove('arriving'); }, 4000); /* just in case */
    }
  } catch (e) {}
  page.style.cursor = ''; /* styles.css hides the mouse from here on */
})();
