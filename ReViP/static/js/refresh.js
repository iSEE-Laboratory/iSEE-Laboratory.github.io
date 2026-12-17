"use strict";

// Keep page reloads starting cleanly at the top instead of getting stuck on a previous #hash (e.g. #demo).
const navEntry = performance.getEntriesByType?.('navigation')?.[0];
if (navEntry && navEntry.type === 'reload') {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
}
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const id = link.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

const header=document.getElementById('site-header');
const menuToggle=document.getElementById('menu-toggle');
const navigation=document.getElementById('site-nav');
function updateHeader(){header.classList.toggle('is-scrolled',window.scrollY>24);}
function closeMenu(){menuToggle.setAttribute('aria-expanded','false');navigation.classList.remove('is-open');header.classList.remove('menu-open');}
updateHeader();window.addEventListener('scroll',updateHeader,{passive:true});
menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';menuToggle.setAttribute('aria-expanded',String(open));navigation.classList.toggle('is-open',open);header.classList.toggle('menu-open',open);});
navigation.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menuToggle.getAttribute('aria-expanded')==='true'){closeMenu();menuToggle.focus();}});

function loadVideo(video) {
  let changed=false;
  video.querySelectorAll('source[data-src]').forEach(source=>{source.src=source.dataset.src;delete source.dataset.src;changed=true;});
  if(changed)video.load();
}
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const heroVideo=document.getElementById('hero-video');
const heroToggle=document.getElementById('hero-toggle');
function syncHeroPlayback(){const playing=!heroVideo.paused;heroToggle.textContent=playing?'Pause background Ⅱ':'Play background ▶';heroToggle.setAttribute('aria-label',playing?'Pause background video':'Play background video');}
heroVideo.addEventListener('playing',syncHeroPlayback);heroVideo.addEventListener('pause',syncHeroPlayback);
if(reducedMotion){heroVideo.removeAttribute('autoplay');heroVideo.pause();}
syncHeroPlayback();
heroToggle.addEventListener('click',()=>{if(heroVideo.paused){heroVideo.dataset.userPaused='false';heroVideo.play().catch(syncHeroPlayback);}else{heroVideo.dataset.userPaused='true';heroVideo.pause();}});
if('IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(isIntersecting){loadVideo(target);if(target.hasAttribute('data-observe-video')&&!reducedMotion&&target.dataset.userPaused!=='true')target.play().catch(()=>{});}
      else target.pause();
    });
  },{rootMargin:'120px',threshold:.12});
  document.querySelectorAll('video').forEach(video=>observer.observe(video));
} else document.querySelectorAll('video').forEach(loadVideo);

const dialog=document.getElementById('figure-dialog');let figureTrigger=null;
document.querySelectorAll('[data-zoom]').forEach(button=>button.addEventListener('click',()=>{
  const image=button.querySelector('img');figureTrigger=button;
  document.getElementById('expanded-figure').src=image.currentSrc||image.src;
  document.getElementById('expanded-figure').alt=image.alt;
  document.getElementById('figure-caption').textContent=image.alt;
  dialog.showModal();
}));
document.getElementById('close-figure').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>figureTrigger?.focus());

document.getElementById('copy-citation').addEventListener('click',async()=>{
  const text=document.getElementById('bibtex').textContent;
  const status=document.getElementById('copy-status');
  try {await navigator.clipboard.writeText(text);status.textContent='BibTeX copied.';}
  catch {const range=document.createRange();range.selectNodeContents(document.getElementById('bibtex'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);status.textContent='Citation selected. Copy it using your keyboard.';}
});

async function renderResults() {
  const response=await fetch('./static/revip-data.json');if(!response.ok)throw new Error('Result data unavailable');
  const {methods}=await response.json();const body=document.querySelector('#fc-table tbody');
  const maxima=methods[0].values.map((_,i)=>Math.max(...methods.map(row=>row.values[i])));
  let previousFamily='';
  methods.forEach(method=>{
    const row=document.createElement('tr');
    if(method.ours)row.classList.add('ours-row');
    if(previousFamily&&previousFamily!==method.family)row.classList.add('group-start');
    previousFamily=method.family;
    const name=document.createElement('th');name.scope='row';name.textContent=method.name;row.append(name);
    method.values.forEach((value,i)=>{const cell=document.createElement('td');cell.textContent=`${value}%`;if(value===maxima[i]){cell.classList.add('best');cell.title='Best reported value in this comparison';}row.append(cell);});
    body.append(row);
  });
}
renderResults().catch(()=>{
  const row=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=11;
  cell.textContent='The result table could not be loaded. Please see Table V in the manuscript.';row.append(cell);document.querySelector('#fc-table tbody').append(row);
});

if('IntersectionObserver' in window) {
  const links=[...document.querySelectorAll('.site-header nav a')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting)links.forEach(link=>{if(link.hash===`#${entry.target.id}`)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
  }),{rootMargin:'-15% 0px -60% 0px',threshold:0});
  links.forEach(link=>{const section=document.querySelector(link.hash);if(section)observer.observe(section);});
}


/* Interactive 4-Step Paradigm Evolution (Progressive Reveal over Original Figure 2) */
(function initParadigmStepper() {
  const stage = document.getElementById('paradigm-stepper');
  if (!stage) return;

  const tabs = [...stage.querySelectorAll('[data-step-btn]')];
  const hits = [...stage.querySelectorAll('[data-step-hit]')];
  const takeaway = document.getElementById('paradigm-takeaway');
  const counter = document.getElementById('paradigm-counter');
  const playBtn = document.getElementById('paradigm-play');
  const prevBtn = document.getElementById('paradigm-prev');
  const nextBtn = document.getElementById('paradigm-next');
  const zoomBtn = document.getElementById('paradigm-zoom');
  const img = document.getElementById('paradigm-img');

  const copy = {
    1: {
      tag: '(a)',
      html: 'Vanilla VLAs may suffer from state-dominant bias in progress estimation, leading to false completion.'
    },
    2: {
      tag: '(b)',
      html: 'Externally assisted VLAs pause execution for high-cost modular assistance while remaining constrained by the base VLA.'
    },
    3: {
      tag: '(c)',
      html: 'ReViP internalizes visually grounded task progress via a parallel observer and adaptive modulation, directly improving the VLA’s own responsiveness to visual evidence.'
    },
    4: {
      tag: '(d)',
      html: 'ReViP-Flash further enables end-to-end, VLM-free real-time deployment.'
    }
  };

  let currentStep = reducedMotion ? 4 : 1;
  let timer = null;
  let hasAutoPlayed = false;

  function setStep(step) {
    currentStep = Math.max(1, Math.min(4, step));
    stage.dataset.step = String(currentStep);
    counter.textContent = `${currentStep} / 4`;

    tabs.forEach(tab => {
      const s = Number(tab.dataset.stepBtn);
      const active = s === currentStep;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const info = copy[currentStep];
    takeaway.innerHTML = `<span class="takeaway-step">${info.tag}</span><p>${info.html}</p>`;
  }

  function stopAutoPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    playBtn.classList.remove('is-playing');
    playBtn.textContent = '▶ Play Evolution';
  }

  function startAutoPlay(fromStart = false) {
    stopAutoPlay();
    if (fromStart || currentStep >= 4) setStep(1);
    playBtn.classList.add('is-playing');
    playBtn.textContent = '❚❚ Pause';
    timer = setInterval(() => {
      if (currentStep < 4) setStep(currentStep + 1);
      else stopAutoPlay();
    }, 2600);
  }

  playBtn.addEventListener('click', () => {
    if (timer) stopAutoPlay();
    else startAutoPlay(currentStep >= 4);
  });
  prevBtn.addEventListener('click', () => { stopAutoPlay(); setStep(currentStep === 1 ? 4 : currentStep - 1); });
  nextBtn.addEventListener('click', () => { stopAutoPlay(); setStep(currentStep === 4 ? 1 : currentStep + 1); });
  zoomBtn?.addEventListener('click', () => {
    figureTrigger = zoomBtn;
    document.getElementById('expanded-figure').src = img.currentSrc || img.src;
    document.getElementById('expanded-figure').alt = img.alt;
    document.getElementById('figure-caption').textContent = img.alt;
    dialog.showModal();
  });

  tabs.forEach(tab => tab.addEventListener('click', () => {
    stopAutoPlay();
    setStep(Number(tab.dataset.stepBtn));
  }));
  hits.forEach(hit => hit.addEventListener('click', () => {
    stopAutoPlay();
    setStep(Number(hit.dataset.stepHit));
  }));

  setStep(currentStep);

  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !hasAutoPlayed) {
          hasAutoPlayed = true;
          startAutoPlay(true);
          io.disconnect();
        }
      });
    }, { threshold: 0.35 });
    io.observe(stage);
  }
})();

/* Method Architecture Interactive Spotlight */
(function initMethodSpotlight() {
  const wrap = document.getElementById('method-stage');
  if (!wrap) return;
  const tabs = [...wrap.querySelectorAll('[data-spot]')];
  const cards = [...wrap.querySelectorAll('[data-module-card]')];

  function setSpot(mode) {
    wrap.dataset.spotlight = mode;
    tabs.forEach(t => {
      const active = t.dataset.spot === mode;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
  }

  tabs.forEach(t => t.addEventListener('click', () => setSpot(t.dataset.spot)));
  cards.forEach(c => c.addEventListener('click', () => {
    const mode = c.dataset.moduleCard;
    setSpot(wrap.dataset.spotlight === mode ? 'all' : mode);
  }));
})();
