(() => {
  'use strict';
  const sizes = { waist: ['28','30','32','34','36','38'], top: ['S','M','L','XL','XXL'], cap: ['One size'] };
  const boardshortEdition = document.body.classList.contains('out-the-back');
  const catalogue = [
    ['yellow-stripe-boardshort','Yellow Stripe Boardshort','Boardshorts',79,'Black / Yellow','waist','Black drawcord boardshorts with golden side panels, black block lettering and a sunset badge at the hem.'],
    ['wordmark-tee','Wordmark Tee','Tees',49,'Bone','top','A bone-coloured tee with a Settin Sun wordmark across the chest.'],
    ['sunset-fade-boardshort','Sunset Fade Boardshort','Boardshorts',79,'Black / Sunset Fade','waist','Black drawcord boardshorts with white side panels, pink-to-gold lettering and a sunset badge at the hem.'],
    ['low-tide-cap','Low Tide Cap','Headwear',39,'Black','cap','A low-profile black cap with the sunset motif.'],
    ['sunset-logo-tee','Sunset Logo Tee','Tees',49,'Black','top','A black tee with the sunset mark on the chest.'],
    ['setting-sun-hoodie','Setting Sun Hoodie','Layers',109,'Black','top','A black pullover for the trip home after last light.'],
    ['bush-camo-boardshort','Bush Camo Boardshort','Boardshorts',85,'Black / Bush Camo','waist','Black drawcord boardshorts with a bush-print side panel, black block lettering and a small sunset badge at the hem.']
  ].map(([slug,name,category,price,colour,run,detail]) => ({slug,name,category,price,colour,sizes:sizes[run],detail}));
  // Keep the shared bag valid when moving between editions.
  const bySlug = new Map(catalogue.map(p => [p.slug,p]));
  const pieces = boardshortEdition
    ? ['bush-camo-boardshort', 'yellow-stripe-boardshort', 'sunset-fade-boardshort'].map(slug => bySlug.get(slug))
    : catalogue.filter(p => p.slug !== 'bush-camo-boardshort');
  const storageKey = 'settin-sun-preview-bag-v1';
  const money = value => 'A$' + value;
  const detailDirectory = '../products/details/';
  function productPhotos(p) {
    const filename = p.slug + '.webp';
    const name = p.name + ', ' + p.colour;
    if (!boardshortEdition) {
      const directory = p.slug === 'bush-camo-boardshort' ? detailDirectory : '../products/';
      return [{src:directory + filename, alt:name}];
    }
    if (p.category !== 'Boardshorts') return [];
    const views = [
      {id:'campaign', label:'Studio mockup', src:'../products/campaign/' + filename + '?print=9', alt:'Studio mockup of the ' + name + ', showing the waistband, leg length and contrast side panels'},
      {id:'detail', label:'Fabric detail', src:'../products/fabric/' + filename, alt:'Close-up of the actual side panel and sunset hem badge on the ' + name},
      {id:'front', label:'Front drawing', src:'../products/garment-front/' + filename, alt:'Front garment drawing of the ' + name},
      {id:'back', label:'Back drawing', src:'../products/garment-back/' + filename, alt:'Back garment drawing of the ' + name}
    ];
    if (p.slug === 'bush-camo-boardshort') {
      views.splice(2, 0, {id:'worn', label:'On the boat', src:'../products/fabric/bush-camo-worn.webp', alt:'The real Bush Camo pair worn aboard the tinny, with the printed side panel visible from waist to hem.'});
    }
    return views;
  }
  const quantityLimit = 10;
  let bag = [];
  let chosenSize = '';
  let activePiece;
  const getBag = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(parsed)) return [];
      const lines=[];
      for (const x of parsed){
        if(!bySlug.get(x?.slug)?.sizes.includes(x.size)||!Number.isInteger(x.qty)||x.qty<1)continue;
        const prior=lines.find(line=>line.slug===x.slug&&line.size===x.size);
        if(prior)prior.qty=Math.min(prior.qty+x.qty,quantityLimit);
        else lines.push({slug:x.slug,size:x.size,qty:Math.min(x.qty,quantityLimit)});
      }
      const normalized=JSON.stringify(lines);
      if(normalized!==JSON.stringify(parsed)) {
        try { localStorage.setItem(storageKey,normalized); } catch {}
      }
      return lines;
    } catch { return []; }
  };
  bag = getBag();
  const count = () => bag.reduce((total,x) => total+x.qty,0);
  const subtotal = () => bag.reduce((total,x) => total+bySlug.get(x.slug).price*x.qty,0);
  const countBadges = () => document.querySelectorAll('[data-bag-count]').forEach(el => el.textContent=count());
  function saveBag() {
    try { localStorage.setItem(storageKey,JSON.stringify(bag)); } catch {}
    countBadges();
  }
  const collection = document.querySelector('[data-collection]');
  let filter = 'All';
  const filters = ['All','Boardshorts','Tees','Headwear','Layers'];
  const dialog = document.createElement('dialog');
  dialog.className = 'ss-store-dialog';
  dialog.setAttribute('aria-labelledby','ss-dialog-title');
  document.body.append(dialog);
  const announcer = document.createElement('div');
  announcer.className='ss-store-sr';
  announcer.setAttribute('role','status');
  document.body.append(announcer);
  let opener;
  let restoringHistory = false;
  const panelKey = 'settingSunStorePanel';

  function productUrl(slug, view) {
    const url = new URL(location.href);
    url.searchParams.delete('product');
    url.searchParams.delete('view');
    if (slug) url.searchParams.set('product', slug);
    if (slug && view && view !== 'campaign') url.searchParams.set('view', view);
    return url;
  }
  function updateProductLinks() {
    if (!boardshortEdition) return;
    document.querySelectorAll('a[data-product]').forEach(link => {
      link.href = productUrl(link.dataset.product, link.dataset.startView).href;
    });
  }
  function storePanel(mode, view) {
    if (!boardshortEdition || restoringHistory) return;
    const state = history.state || {};
    const previous = state[panelKey];
    const hasProduct = new URL(location.href).searchParams.has('product');
    const replace = dialog.open || hasProduct || Boolean(previous);
    const url = productUrl(mode === 'piece' ? activePiece.slug : '', view);
    if (previous?.mode === mode && url.href === location.href) return;
    const panel = {mode, returnToStore: replace ? Boolean(previous?.returnToStore) : true};
    history[replace ? 'replaceState' : 'pushState']({...state, [panelKey]:panel}, '', url);
  }
  function restorePanel() {
    restoringHistory = true;
    try {
      const query = new URLSearchParams(location.search);
      const selected = pieces.find(piece => piece.slug === query.get('product'));
      const mode = history.state?.[panelKey]?.mode;
      if (selected) showProduct(selected.slug, {viewId:query.get('view')});
      else if (mode === 'bag') showBag();
      else if (mode === 'checkout') previewCheckout();
      else if (dialog.open) dialog.close();
      updateProductLinks();
    } finally {
      restoringHistory = false;
    }
  }
  function show(markup,mode) {
    if (!dialog.open) opener=document.activeElement;
    dialog.dataset.ssMode=mode;
    dialog.innerHTML='<div class="ss-dialog-head"><button autofocus type="button" data-close aria-label="Close panel">Close <span aria-hidden="true">×</span></button></div>'+markup;
    dialog.scrollTop=0;
    const selectedView = dialog.querySelector('[data-view][aria-pressed="true"]');
    storePanel(mode, selectedView?.dataset.view);
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('[data-close]').focus({preventScroll:true});
  }
  function close(afterClose) {
    if (!dialog.open) return;
    dialog.close();
    if (boardshortEdition) {
      const state = {...history.state};
      if (state[panelKey]?.returnToStore && history.length > 1) {
        if (afterClose) {
          window.addEventListener('popstate', () => requestAnimationFrame(afterClose), {once:true});
        }
        history.back();
        return;
      }
      delete state[panelKey];
      history.replaceState(state, '', productUrl(''));
      updateProductLinks();
    }
    afterClose?.();
  }
  dialog.addEventListener('cancel',event => {
    if (boardshortEdition) {
      event.preventDefault();
      close();
    }
  });
  dialog.addEventListener('close',() => { if(opener?.isConnected) opener.focus({preventScroll:true}); });
  dialog.addEventListener('click',e=>{if(e.target===dialog){const box=dialog.getBoundingClientRect(); if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();}});
  function card(p) {
    const cover = productPhotos(p)[0];
    const title = boardshortEdition ? p.name.replace(/ Boardshort$/, '') : p.name;
    const element = boardshortEdition ? 'a' : 'button';
    const action = boardshortEdition ? 'href="?product='+p.slug+'"' : 'type="button"';
    return '<'+element+' '+action+' class="product-card" data-product="'+p.slug+'" aria-label="View '+p.name+', '+money(p.price)+'"><span class="product-photo"><img loading="lazy" src="'+cover.src+'" alt="'+cover.alt+'"></span><span class="product-caption"><strong>'+title+'</strong><span>'+money(p.price)+'</span></span><span class="product-colour">'+p.colour+'</span></'+element+'>';
  }
  function paintCollection(){
    if(!collection) return;
    const matches=filter==='All'?pieces:pieces.filter(p=>p.category===filter);
    collection.querySelector('.product-grid').innerHTML=matches.map(card).join('');
    collection.querySelectorAll('[data-category]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.category===filter)));
    const matchCount = collection.querySelector('.ss-match-count');
    if (matchCount) matchCount.textContent=matches.length+(matches.length===1?' piece':' pieces');
  }
  if(collection){
    collection.classList.add('ss-store-collection');
    const filterBar = boardshortEdition ? '' : '<div class="store-filterbar"><div class="store-filters" role="group" aria-label="Filter garments">'+filters.map(f=>'<button type="button" data-category="'+f+'">'+f+'</button>').join('')+'</div><span class="ss-match-count" aria-live="polite"></span></div>';
    const priceNote = boardshortEdition ? 'Preview prices in AUD' : 'Sample range · Prices in AUD';
    collection.innerHTML='<div class="collection-heading"><h2></h2><p class="ss-range-note">'+priceNote+'</p></div>'+filterBar+'<div class="product-grid"></div>';
    collection.querySelector('h2').textContent=collection.dataset.collectionTitle||(boardshortEdition?'Shop the boardshorts':'Shop the collection');
    paintCollection();
  }
  function boardiePanel(p, views, current) {
    const thumbs = views.map(view => `
      <button type="button" data-view="${view.id}" aria-label="${view.label}" title="${view.label}"
              aria-pressed="${view === current}" aria-controls="ss-piece-image">
        <img src="${view.src}" alt="" width="52" height="64">
      </button>`).join('');
    const swatches = pieces.map(piece => `
      <button type="button" data-variant="${piece.slug}" aria-label="${piece.name}"
              aria-pressed="${piece === p}">
        <img src="../products/fabric/${piece.slug}.webp" alt="" width="32" height="26">
      </button>`).join('');
    const waistButtons = p.sizes.map(size => `
      <button type="button" data-size="${size}" aria-pressed="${size === chosenSize}"
              aria-label="${size} inch waist">${size}</button>`).join('');
    return `<div class="ss-piece ss-boardie-product">
      <header class="ss-product-intro">
        <h2 id="ss-dialog-title">${p.name}</h2>
        <p class="ss-piece-price">${money(p.price)}</p>
      </header>
      <div class="ss-product-gallery">
        <figure class="ss-gallery-figure">
          <div class="ss-piece-photo"><img data-piece-photo id="ss-piece-image" src="${current.src}" alt="${current.alt}"></div>
          <figcaption data-view-name aria-live="polite">${current.label}</figcaption>
        </figure>
        <div class="ss-photo-options" role="group" aria-label="Product views">${thumbs}</div>
      </div>
      <div class="ss-piece-info ss-product-options">
        <p class="ss-description">${p.detail}</p>
        <fieldset class="ss-colour-picker">
          <legend>Colourway <span>${p.colour}</span></legend>
          <div>${swatches}</div>
        </fieldset>
        <fieldset class="ss-waist-picker">
          <legend>Waist size <span>Inches</span></legend>
          <div>${waistButtons}</div>
        </fieldset>
        <p class="ss-dialog-status" role="status"></p>
        <button type="button" class="ss-primary" data-add>Add to bag</button>
      </div>
    </div>`;
  }
  function showProduct(slug, {size = '', viewId} = {}) {
    const p = bySlug.get(slug);
    if (!p) return;
    const views = productPhotos(p);
    const cover = views[0];
    if (!cover) return;
    activePiece = p;
    chosenSize = p.sizes.includes(size) ? size : (p.sizes.length === 1 ? p.sizes[0] : '');
    if (boardshortEdition) {
      const view = views.find(photo => photo.id === viewId) || cover;
      show(boardiePanel(p, views, view), 'piece');
      return;
    }
    const photo = '<div class="ss-piece-photo"><img id="ss-piece-image" data-piece-photo src="'+cover.src+'" alt="'+cover.alt+'"></div>';
    show('<div class="ss-piece">'+photo+'<div class="ss-piece-info"><p class="ss-kicker">'+p.category+'</p><h2 id="ss-dialog-title">'+p.name+'</h2><p class="ss-piece-price">'+money(p.price)+' AUD</p><p class="ss-description">'+p.detail+'</p><p class="ss-tone">'+p.colour+'</p><fieldset><legend>Size</legend>'+p.sizes.map(s=>'<button type="button" data-size="'+s+'" aria-pressed="'+(s===chosenSize)+'">'+s+'</button>').join('')+'</fieldset><p class="ss-dialog-status" role="status"></p><button type="button" class="ss-primary" data-add>Add to bag</button></div></div>','piece');
  }
  function showBag(note='') {
    const rows=bag.map((line,index)=>{
      const p=bySlug.get(line.slug);
      const src = productPhotos(p)[0]?.src;
      const thumb = src ? '<img src="'+src+'" alt="">' : '';
      return '<div class="ss-bag-line'+(src?'':' ss-without-photo')+'">'+thumb+'<div><strong>'+p.name+'</strong><small>'+p.colour+' / '+line.size+'</small><div class="ss-stepper"><button type="button" data-qty="-1" data-line="'+index+'" aria-label="Decrease quantity of '+p.name+'">−</button><span>'+line.qty+'</span><button type="button" data-qty="1" data-line="'+index+'" aria-label="Increase quantity of '+p.name+'">+</button></div></div><div class="ss-bag-amount">'+money(p.price*line.qty)+'<button type="button" data-remove="'+index+'">Remove</button></div></div>';
    }).join('');
    const checkoutLabel=window.settinSunShop?.checkoutLabel||'Preview checkout';
    const previewNote = boardshortEdition && !window.settinSunShop?.checkout
      ? '<p class="ss-bag-note">Preview checkout. No payment will be taken.</p>'
      : '';
    show('<div class="ss-bag"><h2 id="ss-dialog-title">Your bag</h2><p class="ss-dialog-status" role="status">'+note+'</p>'+(bag.length?rows+'<div class="ss-subtotal"><strong>Subtotal</strong><strong>'+money(subtotal())+' AUD</strong></div>'+previewNote+'<button type="button" class="ss-primary" data-checkout></button>':'<p class="ss-empty">Your bag is empty.</p><button type="button" class="ss-primary" data-browse>Explore the collection</button>')+'</div>','bag');
    if(bag.length)dialog.querySelector('[data-checkout]').textContent=checkoutLabel;
  }
  function previewCheckout() {
    const lines=bag.map(x=>'<div class="ss-summary-line"><span>'+bySlug.get(x.slug).name+' <small>'+x.size+' × '+x.qty+'</small></span><b>'+money(bySlug.get(x.slug).price*x.qty)+'</b></div>').join('');
    show('<div class="ss-bag"><h2 id="ss-dialog-title">Checkout preview</h2><p class="ss-empty">Review your sample order. Payments are disabled in this design preview.</p>'+lines+'<div class="ss-subtotal"><strong>Subtotal</strong><strong>'+money(subtotal())+' AUD</strong></div><button class="ss-primary" type="button" data-show-bag>Back to bag</button></div>','checkout');
  }
  document.addEventListener('click',async event=>{
    const target=event.target.closest('button,a');
    if(!target)return;
    if(target.hasAttribute('data-category')){
      filter=target.dataset.category; paintCollection(); return;
    }
    if (target.hasAttribute('data-product')) {
      if (boardshortEdition && target.tagName === 'A' &&
          (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return;
      event.preventDefault();
      showProduct(target.dataset.product, {viewId:target.dataset.startView});
      return;
    }
    if (target.hasAttribute('data-variant')) {
      const slug = target.dataset.variant;
      if (!boardshortEdition || !pieces.some(p => p.slug === slug) || activePiece?.slug === slug) return;
      const viewId = dialog.querySelector('[data-view][aria-pressed="true"]')?.dataset.view;
      const previousScroll = dialog.scrollTop;
      showProduct(slug, {size:chosenSize, viewId});
      dialog.scrollTop = previousScroll;
      dialog.querySelector('[data-variant][aria-pressed="true"]').focus({preventScroll:true});
      announcer.textContent = activePiece.name + ' selected, ' + money(activePiece.price) + '.';
      return;
    }
    if(target.hasAttribute('data-view') && activePiece){
      const view = productPhotos(activePiece).find(photo => photo.id === target.dataset.view);
      if (!view) return;
      const image = dialog.querySelector('[data-piece-photo]');
      image.src = view.src;
      image.alt = view.alt;
      dialog.querySelector('[data-view-name]').textContent = view.label;
      storePanel('piece', view.id);
      dialog.querySelectorAll('[data-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===target)));
      return;
    }
    if(target.hasAttribute('data-bag')||target.hasAttribute('data-show-bag')){event.preventDefault();showBag();return;}
    if(target.hasAttribute('data-close')){close();return;}
    if(target.hasAttribute('data-size')){
      chosenSize=target.dataset.size;
      dialog.querySelectorAll('[data-size]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===target)));
      dialog.querySelector('.ss-dialog-status').textContent='';return;
    }
    if(target.hasAttribute('data-add')){
      if(!activePiece||!chosenSize){dialog.querySelector('.ss-dialog-status').textContent='Choose a size to add this piece.';dialog.querySelector('[data-size]')?.focus();return;}
      const existing=bag.find(x=>x.slug===activePiece.slug&&x.size===chosenSize);
      if(existing && existing.qty>=quantityLimit){dialog.querySelector('.ss-dialog-status').textContent='You can add up to 10 of each size.';return;}
      if(existing)existing.qty++;else bag.push({slug:activePiece.slug,size:chosenSize,qty:1});
      saveBag();showBag('Added to bag.');announcer.textContent=activePiece.name+' added to bag.';return;
    }
    if(target.hasAttribute('data-qty')||target.hasAttribute('data-remove')){
      const index=Number(target.dataset.line??target.dataset.remove);
      if(!bag[index]) return;
      if(target.hasAttribute('data-remove'))bag.splice(index,1);
      else {
        const next=bag[index].qty+Number(target.dataset.qty);
        if(next>quantityLimit){dialog.querySelector('.ss-dialog-status').textContent='You can add up to 10 of each size.';return;}
        bag[index].qty=next;if(next===0)bag.splice(index,1);
      }
      saveBag();showBag();
      dialog.querySelector('[data-line="'+index+'"][data-qty="1"]')?.focus({preventScroll:true});return;
    }
    if(target.hasAttribute('data-browse')){close(() => collection?.scrollIntoView());return;}
    if(target.hasAttribute('data-checkout')){
      if(window.settinSunShop?.checkout) {
        try{await window.settinSunShop.checkout(bag.map(x=>({...x})));}catch(error){dialog.querySelector('.ss-dialog-status').textContent=error.message||'The bag could not be transferred. Please try again.';}
      } else previewCheckout();
    }
  });
  window.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null){bag=getBag();countBadges();if(dialog.open&&dialog.dataset.ssMode!=='piece')showBag();}});
  if (boardshortEdition) {
    window.addEventListener('popstate', restorePanel);
    window.addEventListener('hashchange', updateProductLinks);
    restorePanel();
  }
  countBadges();
})();
