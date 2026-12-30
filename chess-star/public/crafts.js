/* v0.17 — Crafts, Manual Crafts, XP Book percentages, metal skins, Power Level */
(function(){
  'use strict';
  var ACCT=function(){ return localStorage.getItem('chessstar_acct_code')||'local'; };
  var LANG=function(){ return window.currentLang||localStorage.getItem('chessstar_lang')||'en'; };
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function toast(msg){ try{ if(window.showToast) window.showToast(msg); }catch(e){} }

  // ── METAL SKINS (crafted in Scraps & Safes) ──
  var METAL_PAL={
    bronze:{w:{fill:'#e0a060',dark:'#6b3a12',light:'#ffd0a0',shine:'#fff2d8'},b:{fill:'#8a5a2a',dark:'#3a1e08',light:'#c08850',shine:'#e8c090'}},
    silver:{w:{fill:'#e8eef5',dark:'#5a6470',light:'#ffffff',shine:'#ffffff'},b:{fill:'#9aa4b0',dark:'#3a424c',light:'#d0d8e0',shine:'#f0f4f8'}},
    gold:{w:{fill:'#ffd84a',dark:'#8a6208',light:'#fff0a0',shine:'#ffffff'},b:{fill:'#c8961e',dark:'#5a3e04',light:'#f0c84a',shine:'#fff0a0'}},
    obsidian:{w:{fill:'#6a4a9a',dark:'#1a0a2a',light:'#b090e0',shine:'#e8d8ff'},b:{fill:'#3a2456',dark:'#0e0518',light:'#7a5aa8',shine:'#c0a0e8'}}
  };
  var METAL_NAMES={
    bronze:{en:'Bronze',ro:'Bronz',ru:'Бронза'},
    silver:{en:'Silver',ro:'Argint',ru:'Серебро'},
    gold:{en:'Gold',ro:'Aur',ru:'Золото'},
    obsidian:{en:'Obsidian',ro:'Obsidian',ru:'Обсидиан'}
  };
  try{
    if(typeof SKIN_DEFS!=='undefined' && !SKIN_DEFS.some(function(s){return s.id==='bronze';})){
      SKIN_DEFS.push({id:'bronze',name:'Bronze',cat:'metal',catName:'Metal',added:3});
      SKIN_DEFS.push({id:'silver',name:'Silver',cat:'metal',catName:'Metal',added:4});
      SKIN_DEFS.push({id:'gold',name:'Gold',cat:'metal',catName:'Metal',added:5});
      SKIN_DEFS.push({id:'obsidian',name:'Obsidian',cat:'metal',catName:'Metal',added:6});
    }
    var _gp=window.getPal, _metalCache={};
    window.getPal=function(isLight, skin, ornOff){
      if(METAL_PAL[skin]){
        var ck=skin+(isLight?'|w':'|b')+(ornOff?'|n':'');
        if(!_metalCache[ck]){
          var base=METAL_PAL[skin][isLight?'w':'b'];
          _metalCache[ck]=Object.assign({},base,{sk:skin,orn:!ornOff,style:'metal',outline:isLight?'#1a1a1a':'#ffffff',outlineW:1.6,isLight:!!isLight});
        }
        return _metalCache[ck];
      }
      return _gp.call(window, isLight, skin, ornOff);
    };
    var _dps=window.drawPieceShape;
    window.drawPieceShape=function(ctx,type,pal,shadow,anim){
      if(pal && pal.style==='metal' && type!=='SAFE'){
        if(shadow){ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=5;ctx.shadowOffsetY=3;}
        ctx.lineJoin='round'; ctx.lineCap='round';
        try{
          if(type==='P'&&typeof drawP==='function') drawP(ctx,pal);
          else if(type==='R'&&typeof drawR==='function') drawR(ctx,pal);
          else if(type==='N'&&typeof drawN==='function') drawN(ctx,pal);
          else if(type==='B'&&typeof drawB==='function') drawB(ctx,pal);
          else if(type==='Q'&&typeof drawQ==='function') drawQ(ctx,pal);
          else if(type==='K'&&typeof drawK==='function') drawK(ctx,pal);
        }catch(e){}
        if(shadow){ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.shadowColor='transparent';}
        return;
      }
      return _dps.apply(window, arguments);
    };
  }catch(e){}

  // ── ITEM METADATA ──
  var CUSTOM_NAMES={
    'ember':{en:'Ember',ro:'Ember',ru:'Ember'},
    'galaxy-crate':{en:'Galaxy Crate',ro:'Ladă Galaxy',ru:'Ящик Galaxy'},
    'bronze-safe':{en:'Bronze Safe',ro:'Seif de Bronz',ru:'Бронзовый сейф'},
    'silver-safe':{en:'Silver Safe',ro:'Seif de Argint',ru:'Серебряный сейф'},
    'gold-safe':{en:'Gold Safe',ro:'Seif de Aur',ru:'Золотой сейф'},
    'obsidian-safe':{en:'Obsidian Safe',ro:'Seif din Obsidian',ru:'Обсидиановый сейф'}
  };
  var CUSTOM_ICON={
    'bronze-safe':'/icons/box/safes/bronze-safe.svg',
    'silver-safe':'/icons/box/safes/silver-safe.svg',
    'gold-safe':'/icons/box/safes/gold-safe.svg',
    'obsidian-safe':'/icons/box/safes/obsidian-safe.svg',
    'galaxy-crate':'/icons/pfp/galaxy.webp',
    'ember':'/icons/items/ember.svg'
  };
  function langPick(o){ return (o && (o[LANG()]||o.en)) || ''; }
  function itemName(id){ if(CUSTOM_NAMES[id]) return langPick(CUSTOM_NAMES[id]); return (window.csItemName? window.csItemName(id,true): id); }
  function itemIcon(id){ return CUSTOM_ICON[id] || ('/icons/items/'+id+'.webp'); }
  try{
    var _csn=window.csSkinName;
    window.csSkinName=function(id){
      if(id && METAL_PAL[id]) return langPick(METAL_NAMES[id]);
      return _csn ? _csn(id) : id;
    };
    var _cscn=window.csSkinCatName;
    window.csSkinCatName=function(sk){
      if(sk && sk.cat==='metal') return LANG()==='ro'?'Metal':(LANG()==='ru'?'Металл':'Metal');
      return _cscn ? _cscn(sk) : '';
    };
  }catch(e){}

  var T={
    en:{crafts:'CRAFTS',inventory:'INVENTORY',recipes:'RECIPES',hint:'Tap an item to select it. Hold and slide left or right to change the amount. Use PUT BACK to return it to the inventory. Double-tap a cell in the grid to merge the same items. Leaving Crafts returns the item in your hand to the inventory.',craft:'CRAFT',crafted:'Crafted',notEnough:'Not enough items',maxLevel:'MAX LEVEL',upgrade:'UPGRADE',notEnoughAmethyst:'Not enough Amethyst',upgraded:'Power level upgraded',choosePiece:'CHOOSE A PIECE',noBook:'No XP Book',noNova:'Not enough Nova',skinFor:'Skin',bothColors:'for White & Black',totem:'TOTEM',potion:'POTION',totem2:'TOTEM 2',brightPower:'BRIGHT POWER',emberSlot:'EMBER',unlockL1:'1st Totem slot',unlockL2:'Potions for this piece',unlockL3:'2nd Totem slot',unlockL4:'Bright Power',unlockL5:'Ember for this piece',noRecipe:'No recipe',powerLevel:'POWER LEVEL',lvl:'LV',cur:'CURRENT LEVEL',cats:{safes:'Scraps & Safes',resources:'Resources',crates:'Crates'},fee:'fee',noPieces:'No unlocked pieces',other:'Other',handFull:'Hand full',putBack:'PUT BACK',safeCrafting:'Safe is being crafted'},
    ro:{crafts:'MEȘTEȘUGURI',inventory:'INVENTAR',recipes:'REȚETE',hint:'Atinge un obiect ca să-l selectezi. Ține apăsat și mișcă stânga/dreapta pentru cantitate. Folosește PUNE LA LOC ca să-l întorci în inventar. Atinge de două ori o celulă din grilă ca să unești obiectele identice. Dacă ieși din Crafts, obiectul din mână se întoarce în inventar.',craft:'FABRICĂ',crafted:'Fabricat',notEnough:'Nu ai suficiente obiecte',maxLevel:'NIVEL MAXIM',upgrade:'ÎMBUNĂTĂȚEȘTE',notEnoughAmethyst:'Nu ai suficient Amethyst',upgraded:'Nivel de putere crescut',choosePiece:'ALEGE O PIESĂ',noBook:'Nu ai Carte XP',noNova:'Nu ai suficient Nova',skinFor:'Skin',bothColors:'pentru Alb & Negru',totem:'TOTEM',potion:'POȚIUNE',totem2:'TOTEM 2',brightPower:'BRIGHT POWER',emberSlot:'EMBER',unlockL1:'Primul slot de totem',unlockL2:'Poțiuni pentru această piesă',unlockL3:'Al doilea slot de totem',unlockL4:'Bright Power',unlockL5:'Ember pentru această piesă',noRecipe:'Nicio rețetă',powerLevel:'NIVEL DE PUTERE',lvl:'NV',cur:'NIVEL CURENT',cats:{safes:'Cioburi & Seifuri',resources:'Resurse',crates:'Lăzi'},fee:'taxă',noPieces:'Nicio piesă deblocată',other:'Altele',handFull:'Mâna este plină',putBack:'PUNE LA LOC',safeCrafting:'Seiful se fabrică'},
    ru:{crafts:'РЕМЁСЛА',inventory:'ИНВЕНТАРЬ',recipes:'РЕЦЕПТЫ',hint:'Нажми на предмет, чтобы выбрать его. Зажми и двигай влево/вправо, чтобы изменить количество. Нажми ВЕРНУТЬ, чтобы положить его обратно в инвентарь. Дважды нажми на ячейку сетки, чтобы объединить одинаковые предметы. При выходе из ремёсел предмет из руки вернётся в инвентарь.',craft:'СОЗДАТЬ',crafted:'Создано',notEnough:'Недостаточно предметов',maxLevel:'МАКС. УРОВЕНЬ',upgrade:'УЛУЧШИТЬ',notEnoughAmethyst:'Недостаточно Amethyst',upgraded:'Уровень силы повышен',choosePiece:'ВЫБЕРИ ФИГУРУ',noBook:'Нет книги XP',noNova:'Недостаточно Nova',skinFor:'Скин',bothColors:'для белых и чёрных',totem:'ТОТЕМ',potion:'ЗЕЛЬЕ',totem2:'ТОТЕМ 2',brightPower:'BRIGHT POWER',emberSlot:'EMBER',unlockL1:'1-й слот тотема',unlockL2:'Зелья для этой фигуры',unlockL3:'2-й слот тотема',unlockL4:'Bright Power',unlockL5:'Ember для этой фигуры',noRecipe:'Нет рецепта',powerLevel:'УРОВЕНЬ СИЛЫ',lvl:'УР',cur:'ТЕКУЩИЙ УРОВЕНЬ',cats:{safes:'Осколки и сейфы',resources:'Ресурсы',crates:'Ящики'},fee:'плата',noPieces:'Нет открытых фигур',other:'Другое',handFull:'Рука занята',putBack:'ВЕРНУТЬ',safeCrafting:'Сейф создаётся'}
  };
  function t(k){ var d=T[LANG()]||T.en; return (d && d[k]) || T.en[k] || k; }
  function catLabel(id){ var d=T[LANG()]||T.en; return (d.cats && d.cats[id]) || T.en.cats[id] || id; }

  // ── XP BOOKS (each book keeps its own remaining percentage) ──
  var _booksKey=function(){ return 'chessstar_books_'+ACCT(); };
  window.csGetBooks=function(){
    var arr=null;
    try{ arr=JSON.parse(localStorage.getItem(_booksKey())||'null'); }catch(e){}
    if(!Array.isArray(arr)){
      var inv=window.csGetInventory?window.csGetInventory():{};
      var n=Math.max(0,parseInt(inv['xp-book'],10)||0);
      arr=[]; for(var i=0;i<n;i++) arr.push(100);
      try{ localStorage.setItem(_booksKey(), JSON.stringify(arr)); }catch(e){}
    }
    arr=arr.map(function(x){ return Math.max(0,Math.min(100,Math.round(Number(x)||0))); }).filter(function(x){ return x>0; });
    try{
      var inv2=window.csGetInventory();
      if(arr.length>0) inv2['xp-book']=arr.length; else delete inv2['xp-book'];
      localStorage.setItem('chessstar_items_'+ACCT(), JSON.stringify(inv2));
    }catch(e){}
    return arr;
  };
  window.csSaveBooks=function(arr){
    arr=(arr||[]).map(function(x){ return Math.max(0,Math.min(100,Math.round(Number(x)||0))); }).filter(function(x){ return x>0; });
    try{ localStorage.setItem(_booksKey(), JSON.stringify(arr)); }catch(e){}
    try{
      var inv=window.csGetInventory();
      if(arr.length>0) inv['xp-book']=arr.length; else delete inv['xp-book'];
      localStorage.setItem('chessstar_items_'+ACCT(), JSON.stringify(inv));
    }catch(e){}
  };
  window.csSpendBookPct=function(pct){
    pct=Math.max(1,parseInt(pct,10)||10);
    var arr=window.csGetBooks().slice().sort(function(a,b){ return a-b; });
    if(!arr.length) return false;
    arr[0]-=pct;
    window.csSaveBooks(arr.filter(function(x){ return x>0; }));
    try{ window.csRenderInventory&&window.csRenderInventory(); }catch(e){}
    return true;
  };
  var _addItem=window.csAddItem;
  window.csAddItem=function(id, amount){
    var add=Math.max(0, parseInt(amount,10)||0);
    if(id==='xp-book'){
      if(!add) return window.csGetBooks().length;
      var arr=window.csGetBooks(); for(var i=0;i<add;i++) arr.push(100);
      window.csSaveBooks(arr);
      try{ window.csRenderInventory&&window.csRenderInventory(); }catch(e){}
      try{ refreshCraftsUI(); }catch(e){}
      return arr.length;
    }
    var r=_addItem ? _addItem(id, amount) : 0;
    try{ refreshCraftsUI(); }catch(e){}
    return r;
  };
  window.csSpendItem=function(id, amount){
    var n=Math.max(0,parseInt(amount,10)||0);
    var inv=window.csGetInventory?window.csGetInventory():{};
    var have=Math.max(0,parseInt(inv[id],10)||0);
    if(have<n) return false;
    if(have-n>0) inv[id]=have-n; else delete inv[id];
    try{ localStorage.setItem('chessstar_items_'+ACCT(), JSON.stringify(inv)); }catch(e){}
    try{ window.csRenderInventory&&window.csRenderInventory(); }catch(e){}
    return true;
  };
  function invCount(id){ var inv=window.csGetInventory?window.csGetInventory():{}; return Math.max(0,parseInt(inv[id],10)||0); }
  function bookCount(){ return window.csGetBooks?window.csGetBooks().length:0; }
  function totalFor(id){ return id==='xp-book' ? bookCount() : invCount(id); }

  // ── RECIPES ──
  function ring(id,q,cid,cq){ return [[id,q],[id,q],[id,q],[id,q],[cid,cq],[id,q],[id,q],[id,q],[id,q]]; }
  function skinRing(id){ return [null,[id,5],[id,5],[id,5],['matter',1],[id,5],[id,5],[id,5],null]; }
  var RECIPES=[
    {id:'xp-book',cat:'resources',out:{id:'xp-book',qty:1},grid:[['sheet-of-paper',80],['sheet-of-paper',80],null,['sheet-of-paper',80],['sheet-of-paper',80],null,['xp',100],['sheet-of-paper',80],null]},
    {id:'galaxy-crate',cat:'crates',out:{id:'galaxy-crate',qty:1},grid:[null,['stellar-point',10],null,['stellar-point',10],['matter',3],['stellar-point',10],null,['xp',30],null]},
    {id:'ember',cat:'resources',out:{id:'ember',qty:1},grid:[null,['coal',25],null,['coal',25],['gleam',2],['coal',25],null,['coal',25],null]},
    {id:'thytsfire',cat:'resources',out:{id:'thytsfire',qty:1},grid:[null,['amethyst',10],null,['coal',10],['matter',2],['amethyst',10],['coal',10],['amethyst',10],['coal',10]]},
    {id:'gleam',cat:'resources',out:{id:'gleam',qty:1},grid:[null,null,null,['matter',1],null,['brighty',1],['matter',1],null,['brighty',1]]},
    {id:'power-key',cat:'resources',out:{id:'power-key',qty:1},grid:[null,null,null,['key',1],['thytsfire',1],null,['thytsfire',1],['key',1],null]},
    {id:'brighty',cat:'resources',useBook:true,out:{id:'brighty',qty:1},grid:[null,null,null,['xp-book',1],['matter',1],null,null,null,null]},
    {id:'bronze-safe',cat:'safes',nova:1,out:{id:'bronze-safe',qty:1},grid:ring('bronze',2,'key',1)},
    {id:'silver-safe',cat:'safes',nova:2,out:{id:'silver-safe',qty:1},grid:ring('silver',2,'key',1)},
    {id:'gold-safe',cat:'safes',nova:3,out:{id:'gold-safe',qty:1},grid:ring('gold',2,'key',1)},
    {id:'obsidian-safe',cat:'safes',nova:5,out:{id:'obsidian-safe',qty:1},grid:ring('obsidian',2,'power-key',1)},
    {id:'skin-bronze',cat:'safes',out:{skin:'bronze'},grid:skinRing('bronze')},
    {id:'skin-silver',cat:'safes',out:{skin:'silver'},grid:skinRing('silver')},
    {id:'skin-gold',cat:'safes',out:{skin:'gold'},grid:skinRing('gold')},
    {id:'skin-obsidian',cat:'safes',out:{skin:'obsidian'},grid:skinRing('obsidian')}
  ];
  // Nova fee per craft: 1 for Gleam / Power Key / Thystfire / skins / safes(base), 3 for XP Book / Galaxy Crate / Ember.
  // Brighty costs 1 Nova for 1-2 crafts (ceil(n/2)).
  function novaCost(r, n){
    n=Math.max(1, parseInt(n,10)||1);
    if(r.id==='brighty') return Math.ceil(n/2);
    var per=r.nova||1;
    if(r.id==='xp-book'||r.id==='galaxy-crate'||r.id==='ember') per=3;
    return per*n;
  }
  // Line-style SVG icons (same style as the drawer tabs): each uses currentColor
  var SVG={
    home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h5v5H3zm6.5 0h5v5h-5zM16 3h5v5h-5zM3 9.5h5v5H3zm6.5 0h5v5h-5zM16 9.5h5v5h-5zM3 16h5v5H3zm6.5 0h5v5h-5zm6.5 0h5v5h-5z"/></svg>',
    safes:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1 3v14h14V5H5Zm7 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6ZM18.5 7h1.2v3h-1.2z"/></svg>',
    resources:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9l4-6Zm.9 2L5.6 8h3.7l1.2-3H7.9Zm4.3 0-1.2 3h4l-1.2-3h-1.6Zm2.3 0 1.2 3h3.7l-2.3-3h-2.6ZM6 10l4.6 6.6L9.2 10H6Zm5 0 .3 7.6L13.1 10H11Zm4 0-2.1 6.6L17 10h-2Z"/></svg>',
    crates:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2 3 6.5v11L12 22l9-4.5v-11L12 2Zm0 2.3L5.9 7.4 12 10.5l6.1-3.1L12 4.3ZM5 9.5 8.5 11.3v6.9L5 16.4V9.5Zm5.5 8.7V11.3L14 9.5v6.9l-3.5 1.8Z"/></svg>'
  };
  var CATS=[
    {id:'safes',svg:SVG.safes},
    {id:'resources',svg:SVG.resources},
    {id:'crates',svg:SVG.crates}
  ];
  function shapeKey(cells){
    if(!cells.length) return '';
    var mr=Math.min.apply(null,cells.map(function(c){return c.r;})), mc=Math.min.apply(null,cells.map(function(c){return c.c;}));
    return cells.map(function(c){ return (c.r-mr)+','+(c.c-mc)+','+c.id+','+c.q; }).sort().join('|');
  }
  function layoutKey(cells){
    if(!cells.length) return '';
    var mr=Math.min.apply(null,cells.map(function(c){return c.r;})), mc=Math.min.apply(null,cells.map(function(c){return c.c;}));
    return cells.map(function(c){ return (c.r-mr)+','+(c.c-mc)+','+c.id; }).sort().join('|');
  }
  RECIPES.forEach(function(r){
    var cells=[];
    r.grid.forEach(function(c,i){ if(!c) return; var id=c[0], q=c[1]; if(id==='xp') return; cells.push({r:Math.floor(i/3),c:i%3,id:id,q:q}); });
    r.shape=shapeKey(cells);
    r.layout=layoutKey(cells);
  });
  function totalsOf(r){
    var m={};
    r.grid.forEach(function(c){ if(!c) return; var id=c[0], q=c[1]; if(id==='xp'){ m._xp=(m._xp||0)+q; return; } if(!m[id]) m[id]={cells:0,q:q,sum:0}; m[id].cells++; m[id].sum+=q; });
    return m;
  }
  function totalsShort(r){
    var m=totalsOf(r), parts=[];
    Object.keys(m).forEach(function(id){
      if(id==='_xp'){ parts.push(m[id]+' XP'); return; }
      parts.push(m[id].sum+' '+itemName(id));
    });
    parts.push(novaCost(r,1)+' '+itemName('nova'));
    return parts.join(', ');
  }
  function recipeDisplayName(r){
    if(r.out && r.out.skin) return langPick(METAL_NAMES[r.out.skin])+' '+t('skinFor');
    return itemName(r.out.id);
  }
  function crCellHTML(c){
    if(!c) return '<div class="crCell"></div>';
    var id=c[0], q=c[1];
    if(id==='xp') return '<div class="crCell"><span class="crCellXp">XP</span><span class="crCellQty">'+q+'</span></div>';
    return '<div class="crCell"><img src="'+esc(itemIcon(id))+'"><span class="crCellQty">'+(q>1?q:'')+'</span></div>';
  }
  function crMiniCellHTML(c){
    if(!c) return '<div class="crMiniCell"></div>';
    var id=c[0], q=c[1];
    if(id==='xp') return '<div class="crMiniCell"><span class="crCellXp">XP</span><span class="crCellQty">'+q+'</span></div>';
    return '<div class="crMiniCell"><img src="'+esc(itemIcon(id))+'"><span class="crCellQty">'+(q>1?q:'')+'</span></div>';
  }
  function crOutHTML(r){
    if(r.out && r.out.skin) return '<div class="crOutRow"><span>🎨</span><span>'+esc(langPick(METAL_NAMES[r.out.skin])+' '+t('skinFor'))+' — '+esc(t('bothColors'))+'</span></div>';
    return '<div class="crOutRow"><span>=</span><img src="'+esc(itemIcon(r.out.id))+'"><span>'+esc(itemName(r.out.id))+' × '+r.out.qty+'</span></div>';
  }
  function recipeNeed(r){
    var m=totalsOf(r), miss={};
    Object.keys(m).forEach(function(id){
      if(id==='_xp') return;
      var need=m[id].sum, have = id==='xp-book' ? bookCount() : invCount(id);
      if(have<need) miss[id]=true;
    });
    if(invCount('nova')<novaCost(r,1)) miss.nova=true;
    return miss;
  }
  function isOpen(id){ var m=document.getElementById(id); return !!(m && m.classList.contains('show')); }
  function openModal(id){ var m=document.getElementById(id); if(m) m.classList.add('show'); }
  function closeAllModals(){ ['mcInvModal','mcRecModal','mcRecipeModal','mcInfoPop'].forEach(function(id){ var m=document.getElementById(id); if(m) m.classList.remove('show'); }); }
  window.csCloseModal=function(id){ var m=document.getElementById(id); if(m) m.classList.remove('show'); };

  // ── CRAFTS SCREEN ──
  var craftCat=null, currentRecipeId=null;
  function renderCraftRows(cat){
    var box=document.getElementById('crCraftList'); if(!box) return;
    var html='<div class="crCatHead">'+esc(catLabel(cat))+'</div>';
    RECIPES.filter(function(r){ return r.cat===cat; }).forEach(function(r){
      html+='<button type="button" class="crRow" data-rid="'+esc(r.id)+'"><div class="crGrid">'+r.grid.map(crCellHTML).join('')+'</div>'
        +'<div class="crRowInfo"><div class="crRowName">'+esc(recipeDisplayName(r))+'</div>'
        +'<div class="crTotals">'+esc(totalsShort(r))+'</div>'+crOutHTML(r)+'</div><span class="crArrow">›</span></button>';
    });
    box.innerHTML=html;
    box.querySelectorAll('.crRow').forEach(function(b){ b.onclick=function(){ window.csOpenRecipe(b.getAttribute('data-rid')); }; });
  }
  function renderCats(){
    var el=document.getElementById('crCats'); if(!el) return;
    var html='<button type="button" class="crCat'+(craftCat?'':' on')+'" data-cat=""><span class="crCatCircle">'+SVG.home+'</span><span class="crCatName">'+esc(t('crafts'))+'</span></button>';
    CATS.forEach(function(c){
      html+='<button type="button" class="crCat'+(craftCat===c.id?' on':'')+'" data-cat="'+c.id+'"><span class="crCatCircle">'+c.svg+'</span><span class="crCatName">'+esc(catLabel(c.id))+'</span></button>';
    });
    el.innerHTML=html;
    el.querySelectorAll('.crCat').forEach(function(b){ b.onclick=function(){ window.csCraftCat(b.getAttribute('data-cat')); }; });
  }
  function renderCrafts(){
    var home=document.getElementById('crHome'), page=document.getElementById('crCatPage');
    if(!home || !page) return;
    renderCats();
    var title=document.getElementById('crTopTitle'); if(title) title.textContent=t('crafts');
    if(craftCat){ home.style.display='none'; page.style.display='block'; renderCraftRows(craftCat); }
    else { home.style.display='block'; page.style.display='none'; }
    refreshManual();
  }
  window.csCraftCat=function(id){
    if(hand) putHandBack();
    craftCat=id||null; closeAllModals(); renderCrafts(); var s=document.getElementById('crScroll'); if(s) s.scrollTop=0;
  };
  window.csCraftBack=function(){
    if(isOpen('mcInvModal')||isOpen('mcRecModal')||isOpen('mcRecipeModal')||isOpen('mcInfoPop')){ closeAllModals(); return; }
    if(craftCat){ if(hand) putHandBack(); craftCat=null; renderCrafts(); var s=document.getElementById('crScroll'); if(s) s.scrollTop=0; return; }
    closeManual();
    if(window.goTo) window.goTo('menuScreen');
  };
  window.openCrafts=function(){ craftCat=null; closeAllModals(); closeManual(); if(window.goTo) window.goTo('craftsScreen'); renderCrafts(); };
  window.csCraftRefresh=function(){ renderCrafts(); };

  // ── RECIPE TAB (selected recipe, big grid, red = missing) ──
  function renderRecipeModal(){
    var r=RECIPES.find(function(x){ return x.id===currentRecipeId; }); if(!r) return;
    var ttl=document.getElementById('mcRecipeTitle'); if(ttl) ttl.textContent=recipeDisplayName(r);
    var body=document.getElementById('mcRecipeBody'); if(!body) return;
    var miss=recipeNeed(r);
    var html='<div class="crBigGrid">';
    r.grid.forEach(function(c){
      if(!c){ html+='<div class="crBigCell"></div>'; return; }
      var id=c[0], q=c[1];
      if(id==='xp'){ html+='<div class="crBigCell"><span class="crCellXp">XP</span><span class="crCellQty">'+q+'</span></div>'; return; }
      html+='<div class="crBigCell'+(miss[id]?' bad':'')+'"><img src="'+esc(itemIcon(id))+'"><span class="crCellQty">'+(q>1?q:'')+'</span></div>';
    });
    html+='</div>';
    html+='<div class="crRecipeTotals">'+esc(totalsShort(r))+'</div>';
    html+= (r.out && r.out.skin
      ? '<div class="crOutRow crRecipeOut"><span>🎨</span><span>'+esc(langPick(METAL_NAMES[r.out.skin])+' '+t('skinFor')+' — '+t('bothColors'))+'</span></div>'
      : '<div class="crOutRow crRecipeOut"><span>=</span><img src="'+esc(itemIcon(r.out.id))+'"><span>'+esc(itemName(r.out.id))+' × '+r.out.qty+'</span></div>');
    var can = !Object.keys(miss).length && !(r.out && r.out.skin && !unlockedPieces().length);
    var fee=novaCost(r,1);
    html+='<button type="button" class="crCraftBig'+(can?' ok':'')+'" onclick="csRecipeCraft()"'+(can?'':' disabled')+'><span class="crCraftFee"><img src="/icons/items/nova.webp" alt=""><span>'+fee+' '+esc(itemName('nova'))+'</span></span><span class="crCraftLbl">'+esc(t('craft'))+'</span></button>';
    body.innerHTML=html;
  }
  window.csOpenRecipe=function(rid){
    var r=RECIPES.find(function(x){ return x.id===rid; }); if(!r) return;
    currentRecipeId=rid;
    renderRecipeModal();
    openModal('mcRecipeModal');
  };
  window.csRecipeCraft=function(){
    var r=RECIPES.find(function(x){ return x.id===currentRecipeId; }); if(!r) return;
    if(r.out && r.out.skin && !unlockedPieces().length){ toast(t('noPieces')); return; }
    var miss=recipeNeed(r);
    if(Object.keys(miss).length){ toast(t('notEnough')); return; }
    if(r.useBook && bookCount()<1){ toast(t('noBook')); return; }
    var fee=novaCost(r,1);
    if(fee>0 && !(window.csSpendItem && window.csSpendItem('nova', fee))){ toast(t('noNova')); return; }
    var m=totalsOf(r);
    if(r.useBook){
      if(!window.csSpendBookPct || !window.csSpendBookPct(10)){ toast(t('noBook')); return; }
    } else if(m['xp-book']){
      if(!window.csSpendItem('xp-book', m['xp-book'].sum)){ toast(t('notEnough')); return; }
    }
    Object.keys(m).forEach(function(id){
      if(id==='_xp'||id==='xp-book') return;
      if(window.csSpendItem) window.csSpendItem(id, m[id].sum);
    });
    if(r.out && r.out.skin){ openSkinPicker(r.out.skin); renderRecipeModal(); return; }
    var outId = r.out.id;
    var outQty = r.out.qty||1;
    if(outId==='bronze-safe'||outId==='silver-safe'||outId==='gold-safe'||outId==='obsidian-safe'){
      // Crafted safe: create a Package parcel with a real-time timer instead of
      // adding the safe to the inventory.
      try{
        var code = (localStorage.getItem('chessstar_acct_code')||'').replace(/^#+/,'').trim();
        fetch('/api/account/parcel/craft-safe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code,safeId:outId,qty:outQty})}).then(function(r){return r.json();}).then(function(j){
          if(j && j.ok){ if(window.csInboxReload) window.csInboxReload(); else if(window.csInboxRefresh) window.csInboxRefresh(); }
        }).catch(function(){});
      }catch(e){}
      toast('⏳ '+t('safeCrafting')+': '+itemName(outId));
      refreshManual();
      return;
    }
    if(window.csAddItem) window.csAddItem(outId, outQty);
    toast('✓ '+t('crafted')+': '+itemName(outId)+(outQty>1?' ×'+outQty:''));
    refreshManual();
  };

  // ── MANUAL CRAFTS state (grid + hand selection) ──
  var mgrid=[null,null,null,null,null,null,null,null,null];
  var hand=null;            // { id, amount, source:'inv'|'grid', cell }
  var craftQty=1;
  var gridTapState=null;    // { i, t }
  var invTapState=null;     // { id, t }
  var pickerSkin=null;
  function mcCellEl(i){ return document.querySelector('#mcGrid .mcCell[data-i="'+i+'"]'); }
  // ── press handling: mouse uses pointer events, touch uses touch events so the
  // browser's own long-press (ring, context menu, selection) never takes over ──
  var HOLD_MS=320, MOVE_TOL=10;
  function attachPress(el, handler){
    el.addEventListener('pointerdown', function(ev){
      if(ev.pointerType==='touch' || ev.pointerType==='pen') return;
      handler(ev, false);
    });
    el.addEventListener('touchstart', function(ev){
      if(ev.cancelable) ev.preventDefault();
      var tt=ev.touches && ev.touches[0]; if(!tt) return;
      handler(tt, true);
    }, {passive:false});
    el.addEventListener('contextmenu', function(ev){ ev.preventDefault(); });
  }
  function pressListeners(isTouch, onMove, onUp){
    if(isTouch){
      var tm=function(e){ var tt=e.touches && e.touches[0]; if(!tt) return; if(e.cancelable) e.preventDefault(); onMove(tt); };
      var te=function(e){ var tt=e.changedTouches && e.changedTouches[0]; onUp(tt||null); };
      document.addEventListener('touchmove', tm, {capture:true, passive:false});
      document.addEventListener('touchend', te, true);
      document.addEventListener('touchcancel', te, true);
      return function(){
        document.removeEventListener('touchmove', tm, true);
        document.removeEventListener('touchend', te, true);
        document.removeEventListener('touchcancel', te, true);
      };
    }
    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('pointerup', onUp, true);
    document.addEventListener('pointercancel', onUp, true);
    return function(){
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onUp, true);
    };
  }
  function gridBookCount(){ return mgrid.reduce(function(n,c){ return n+((c&&c.id==='xp-book')?c.qty:0); },0); }
  function gridCount(id){ return mgrid.reduce(function(n,c){ return n+((c&&c.id===id)?c.qty:0); },0); }
  function rootPoint(ev){ var r=document.getElementById('root').getBoundingClientRect(); var s=(r.width/360)||1; return {x:(ev.clientX-r.left)/s, y:(ev.clientY-r.top)/s}; }
  function totalOf(id){
    if(id==='xp-book') return bookCount();
    var n=invCount(id)+gridCount(id);
    if(hand && hand.id===id && hand.source==='grid') n+=hand.amount;
    return n;
  }
  function bubbleAnchor(){
    if(!hand) return null;
    if(hand.source==='grid') return mcCellEl(hand.cell);
    if(isOpen('mcInvModal')) return document.querySelector('#mcInvModalBody .crInvCell[data-id="'+hand.id+'"]');
    return null;
  }
  function placeBubble(b){
    var rootR=document.getElementById('root').getBoundingClientRect(); var s=(rootR.width/360)||1;
    var x=180, y=300, el=bubbleAnchor();
    if(el && el.getBoundingClientRect){
      var r=el.getBoundingClientRect();
      if(r.width>0){
        var bw=b.offsetWidth||140;
        x=(r.left+r.width/2-rootR.left)/s - bw/2;
        y=(r.top-rootR.top)/s - 42;
      }
    }
    x=Math.max(4, Math.min(360-(b.offsetWidth||140)-4, x));
    y=Math.max(4, Math.min(640-36, y));
    b.style.left=x+'px'; b.style.top=y+'px';
  }
  function showBubble(id, amount){
    var b=document.getElementById('mcBubble'); if(!b||!id) return;
    var ico=document.getElementById('mcBubbleIco'); if(ico) ico.src=itemIcon(id);
    var am=document.getElementById('mcBubAmt'); if(am) am.textContent=amount;
    var total=totalOf(id);
    var tot=document.getElementById('mcBubTot'); if(tot) tot.textContent=total;
    var fill=document.getElementById('mcBubFill'); if(fill) fill.style.width=Math.max(0,Math.min(100, Math.round(amount/Math.max(1,total)*100)))+'%';
    b.classList.add('show');
    placeBubble(b);
  }
  function hideBubble(){ var b=document.getElementById('mcBubble'); if(b) b.classList.remove('show'); }
  function refreshBubble(){ if(hand) showBubble(hand.id, hand.amount); else hideBubble(); }

  // return the held item to the inventory (grid stays unchanged; hand becomes empty)
  function putHandBack(){
    if(!hand) return;
    var h=hand; hand=null; gridTapState=null; invTapState=null; hideBubble();
    if(h.source==='grid' && h.id!=='xp-book' && window.csAddItem) window.csAddItem(h.id, h.amount);
    refreshManual();
  }
  // deselect: the held item goes back where it came from (grid cell or inventory)
  function deselectHand(){
    if(!hand) return;
    var h=hand; hand=null; gridTapState=null; invTapState=null; hideBubble();
    if(h.source==='grid' && h.cell!=null){
      var cell=mgrid[h.cell];
      if(cell && cell.id===h.id) cell.qty+=h.amount;
      else if(!cell) mgrid[h.cell]={id:h.id, qty:h.amount};
      else if(h.id!=='xp-book' && window.csAddItem) window.csAddItem(h.id, h.amount);
    }
    refreshManual();
  }
  function addHandQty(target){
    if(!hand) return;
    var h=hand; h.amount+=target;
  }
  function setHandAmount(newAmt){
    if(!hand) return;
    var id=hand.id;
    var maxAmt = hand.source==='inv'
      ? (id==='xp-book' ? Math.max(0, bookCount()-gridBookCount()) : invCount(id))
      : totalOf(id);
    newAmt=Math.max(1, Math.min(Math.max(1,maxAmt), Math.round(newAmt)));
    if(newAmt===hand.amount) return;
    var diff=newAmt-hand.amount;
    if(diff>0){
      var need=diff;
      if(hand.source==='inv'){ hand.amount=newAmt; refreshManual(); showBubble(id, hand.amount); return; }
      // source grid: take from the own cell remainder first
      var own=mgrid[hand.cell];
      if(own && own.id===id && need>0){ var tk=Math.min(need, own.qty); own.qty-=tk; need-=tk; hand.amount+=tk; if(own.qty<=0) mgrid[hand.cell]=null; }
      // then inventory (spent now, moved into the hand)
      if(need>0){
        if(id==='xp-book'){
          var free=Math.max(0, bookCount()-gridBookCount()-hand.amount);
          var tb=Math.min(need, free); hand.amount+=tb; need-=tb;
        } else {
          var takeInv=Math.min(need, invCount(id));
          if(takeInv>0 && window.csSpendItem && window.csSpendItem(id, takeInv)){ hand.amount+=takeInv; need-=takeInv; }
        }
      }
      // then the other grid cells
      for(var i=0;i<9 && need>0;i++){
        if(i===hand.cell) continue;
        var c=mgrid[i]; if(!c||c.id!==id) continue;
        var tk2=Math.min(need, c.qty); c.qty-=tk2; need-=tk2; hand.amount+=tk2; if(c.qty<=0) mgrid[i]=null;
      }
    } else {
      var give=-diff;
      if(hand.source==='grid' && hand.cell!=null){
        var cell=mgrid[hand.cell];
        if(cell && cell.id===id) cell.qty+=give;
        else if(!cell) mgrid[hand.cell]={id:id, qty:give};
        else if(id!=='xp-book' && window.csAddItem) window.csAddItem(id, give);
      }
      hand.amount=newAmt;
    }
    refreshManual();
    showBubble(id, hand.amount);
  }

  // ── INVENTORY TAB (grouped like the main inventory) ──
  function renderInvTab(){
    var body=document.getElementById('mcInvModalBody'); if(!body) return;
    var inv=window.csGetInventory?window.csGetInventory():{};
    var groups=window.csItemGroups||[], seen={}, html='';
    var handTxt = hand ? (' · '+itemName(hand.id)+' ×'+hand.amount) : '';
    html+='<button type="button" class="crPutBack'+(hand?' has':'')+'" id="mcPutBack"><span class="crPutBackIco">↩</span><span class="crPutBackTxt">'+esc(t('putBack'))+esc(handTxt)+'</span></button>';
    // Safes are never inventory items: they exist only as Packages after crafting.
    function isSafeItem(id){ return /-safe$/.test(String(id||'')); }
    function tile(it){
      var id=it.id;
      if(isSafeItem(id)) return '';
      var cnt = id==='xp-book' ? Math.max(0, bookCount()-gridBookCount()) : Math.max(0, parseInt(inv[id],10)||0);
      if(cnt<=0) return '';
      var selNow = hand && hand.source==='inv' && hand.id===id;
      return '<button type="button" class="crInvCell'+(selNow?' sel':'')+'" data-id="'+esc(id)+'"><img src="'+esc(it.icon||('/icons/items/'+id+'.webp'))+'" alt="" draggable="false"><span class="crInvName">'+esc(itemName(id))+'</span><span class="crInvQ">×'+cnt+'</span></button>';
    }
    groups.forEach(function(g){
      var inner='';
      (g.items||[]).forEach(function(it){ if(seen[it.id]) return; seen[it.id]=1; inner+=tile(it); });
      if(inner) html+='<div class="crInvGroup"><div class="crInvGroupHead">'+esc(window.tr?window.tr(g.i18n,g.title):g.title)+'</div><div class="crInvGrid">'+inner+'</div></div>';
    });
    var extra='';
    Object.keys(inv).forEach(function(id){
      if(seen[id]||id==='pfp'||id==='sticker') return;
      if((parseInt(inv[id],10)||0)<=0) return;
      seen[id]=1; extra+=tile({id:id});
    });
    if(extra) html+='<div class="crInvGroup"><div class="crInvGroupHead">'+esc(t('other'))+'</div><div class="crInvGrid">'+extra+'</div></div>';
    if(html.indexOf('crInvGroup')<0) html+='<div class="crInvEmpty">—</div>';
    body.innerHTML=html;
    var pb=document.getElementById('mcPutBack');
    if(pb) pb.onclick=function(){ if(hand) putHandBack(); };
    body.querySelectorAll('.crInvCell').forEach(function(el){
      attachPress(el, function(ev, isTouch){ invCellDown(ev, el.getAttribute('data-id'), isTouch); });
    });
  }
  function updateInvTabInPlace(){
    var body=document.getElementById('mcInvModalBody'); if(!body) return;
    var inv=window.csGetInventory?window.csGetInventory():{};
    body.querySelectorAll('.crInvCell').forEach(function(el){
      var id=el.getAttribute('data-id'); if(!id) return;
      var cnt = id==='xp-book' ? Math.max(0, bookCount()-gridBookCount()) : Math.max(0, parseInt(inv[id],10)||0);
      var q=el.querySelector('.crInvQ'); if(q) q.textContent='×'+cnt;
      el.classList.toggle('sel', !!(hand && hand.source==='inv' && hand.id===id));
    });
    var pb=document.getElementById('mcPutBack');
    if(pb){
      pb.classList.toggle('has', !!hand);
      var pbt=pb.querySelector('.crPutBackTxt');
      if(pbt) pbt.textContent=t('putBack')+(hand?' · '+itemName(hand.id)+' ×'+hand.amount:'');
    }
  }
  window.csOpenInvTab=function(){
    var ttl=document.getElementById('mcInvModalTitle'); if(ttl) ttl.textContent=t('inventory');
    renderInvTab();
    openModal('mcInvModal');
    refreshBubble();
  };
  function selectFromInv(id, amount){
    var total = id==='xp-book' ? Math.max(0, bookCount()-gridBookCount()) : invCount(id);
    if(total<=0) return false;
    hand={id:id, amount:Math.max(1, Math.min(total, amount||total)), source:'inv', cell:null};
    invTapState={id:id, t:Date.now()};
    refreshManual();
    showBubble(id, hand.amount);
    return true;
  }
  function invCellTap(id){
    var now=Date.now();
    if(hand){
      if(hand.source==='inv' && hand.id===id){
        if(invTapState && invTapState.id===id && (now-invTapState.t)>500) deselectHand();
        else invTapState={id:id, t:now};
        return;
      }
      toast(t('handFull'));
      return;
    }
    selectFromInv(id, 0);
  }
  function invAdjustStart(id, ev){
    if(hand && !(hand.source==='inv' && hand.id===id)){ toast(t('handFull')); return null; }
    if(!hand){ if(!selectFromInv(id, 0)) return null; }
    if(!hand || hand.source!=='inv' || hand.id!==id) return null;
    var id2=hand.id;
    var maxAmt = id2==='xp-book' ? Math.max(1, bookCount()-gridBookCount()) : Math.max(1, invCount(id2));
    var baseAmt=hand.amount, startX=ev?ev.clientX:0;
    return {
      move:function(e){
        var dx=e.clientX-startX;
        var step=Math.max(1, maxAmt/120);
        var target=Math.max(1, Math.min(maxAmt, Math.round(baseAmt + dx*step)));
        if(hand && target!==hand.amount) setHandAmount(target);
      },
      end:function(){ invTapState={id:id, t:Date.now()}; }
    };
  }
  function invCellDown(ev, id, isTouch){
    if(!isTouch && ev.button!==undefined && ev.button!==0 && ev.button!==2) return;
    if(!isTouch && ev.cancelable) ev.preventDefault();
    var isRight=(!isTouch && ev.button===2);
    var sx=ev.clientX, sy=ev.clientY, moved=false, tried=false, adj=null, timer=null, unbind=null;
    function startAdj(){ tried=true; adj=invAdjustStart(id, {clientX:sx, clientY:sy}); }
    function onMove(e){
      if(Math.abs(e.clientX-sx)>MOVE_TOL || Math.abs(e.clientY-sy)>MOVE_TOL){
        moved=true;
        if(timer){ clearTimeout(timer); timer=null; }
      }
      if(adj && adj.move) adj.move(e);
    }
    function onUp(e){
      if(timer){ clearTimeout(timer); timer=null; }
      if(unbind){ unbind(); unbind=null; }
      if(adj){ if(adj.end) adj.end(); adj=null; return; }
      if(tried) return;
      if(moved) return;
      if(e && (Math.abs(e.clientX-sx)>MOVE_TOL || Math.abs(e.clientY-sy)>MOVE_TOL)) return;
      invCellTap(id);
    }
    unbind=pressListeners(isTouch, onMove, onUp);
    if(isRight) startAdj();
    else timer=setTimeout(function(){ timer=null; if(!moved) startAdj(); }, HOLD_MS);
  }

  // ── RECIPES TAB (simplified list: grid + result name) ──
  function renderRecTab(){
    var body=document.getElementById('mcRecModalBody'); if(!body) return;
    body.innerHTML=RECIPES.map(function(r){
      return '<button type="button" class="crRecCard" data-rid="'+esc(r.id)+'"><div class="crMiniGrid">'+r.grid.map(crMiniCellHTML).join('')+'</div><div class="crRecCardName">'+esc(recipeDisplayName(r))+'</div></button>';
    }).join('');
    body.querySelectorAll('.crRecCard').forEach(function(el){ el.onclick=function(){ window.csOpenRecipe(el.getAttribute('data-rid')); }; });
  }
  window.csOpenRecTab=function(){
    var ttl=document.getElementById('mcRecModalTitle'); if(ttl) ttl.textContent=t('recipes');
    renderRecTab();
    openModal('mcRecModal');
  };
  window.csInfoOpen=function(){
    var el=document.getElementById('mcInfoTxt'); if(el) el.textContent=t('hint');
    openModal('mcInfoPop');
  };

  // ── grid rendering + taps ──
  function cellView(i){
    var c=mgrid[i];
    var selHere = hand && hand.source==='grid' && hand.cell===i;
    if(selHere){
      var q=((c&&c.id===hand.id)?c.qty:0)+hand.amount;
      return {id:hand.id, qty:q, sel:true};
    }
    if(c && c.qty>0) return {id:c.id, qty:c.qty, sel:false};
    return {id:null, qty:0, sel:false};
  }
  function renderManualGrid(){
    var g=document.getElementById('mcGrid'); if(!g) return;
    if(g.children.length!==9){
      g.innerHTML='';
      for(var i=0;i<9;i++){
        (function(idx){
          var el=document.createElement('div');
          el.className='mcCell'; el.setAttribute('data-i', idx);
          attachPress(el, function(ev, isTouch){ mcCellDown(ev, idx, isTouch); });
          g.appendChild(el);
        })(i);
      }
    }
    var cells=g.children;
    for(var j=0;j<9;j++){
      var v=cellView(j), el=cells[j];
      el.classList.toggle('sel', !!v.sel);
      var key=v.id ? (v.id+'|'+v.qty) : '';
      if(el.getAttribute('data-k')!==key){
        el.setAttribute('data-k', key);
        if(v.id) el.innerHTML='<img src="'+esc(itemIcon(v.id))+'" alt="" draggable="false"><span class="mcCellQty">'+v.qty+'</span>';
        else el.innerHTML='';
      }
    }
  }
  function selectGridCell(i){
    var cell=mgrid[i]; if(!cell||cell.qty<=0) return;
    hand={id:cell.id, amount:cell.qty, source:'grid', cell:i};
    mgrid[i]=null;
    gridTapState={i:i, t:Date.now()};
    refreshManual();
    showBubble(hand.id, hand.amount);
  }
  function placeHandInto(i){
    if(!hand) return;
    var cell=mgrid[i];
    if(cell && cell.id!==hand.id){ toast(t('handFull')); return; }
    if(hand.source==='inv' && hand.id!=='xp-book'){
      if(hand.amount>invCount(hand.id)){ hand.amount=invCount(hand.id); }
      if(hand.amount<=0){ hand=null; hideBubble(); refreshManual(); return; }
      if(!(window.csSpendItem && window.csSpendItem(hand.id, hand.amount))){ toast(t('notEnough')); return; }
    }
    if(cell) cell.qty+=hand.amount;
    else mgrid[i]={id:hand.id, qty:hand.amount};
    hand=null; gridTapState=null; invTapState=null; hideBubble();
    refreshManual();
  }
  function gridCellTap(i){
    var now=Date.now();
    if(!hand){ selectGridCell(i); return; }
    if(hand.source==='grid' && hand.cell===i){
      if(gridTapState && gridTapState.i===i && (now-gridTapState.t)>500){ deselectHand(); return; }
      if(gridTapState && gridTapState.i===i && (now-gridTapState.t)<=500){
        // double tap: merge all cells holding this item into the tapped cell
        var id=hand.id, total=hand.amount;
        for(var j=0;j<9;j++){
          if(j===i) continue;
          var c=mgrid[j];
          if(c && c.id===id){ total+=c.qty; mgrid[j]=null; }
        }
        hand=null; gridTapState=null; hideBubble();
        mgrid[i]={id:id, qty:total};
        refreshManual();
        return;
      }
      gridTapState={i:i, t:now};
      return;
    }
    var cell=mgrid[i];
    if(cell && cell.id!==hand.id){ toast(t('handFull')); return; }
    placeHandInto(i);
  }
  function gridAdjustStart(i, ev){
    if(!hand){
      var cell=mgrid[i]; if(!cell||cell.qty<=0) return null;
      selectGridCell(i);
    } else if(!(hand.source==='grid' && hand.cell===i)){
      var c2=mgrid[i];
      if(c2 && c2.id!==hand.id){ toast(t('handFull')); return null; }
    }
    if(!hand) return null;
    var id=hand.id;
    var maxAmt = hand.source==='inv'
      ? (id==='xp-book' ? Math.max(1, bookCount()-gridBookCount()) : Math.max(1, invCount(id)))
      : Math.max(1, totalOf(id));
    var baseAmt=hand.amount, startX=ev?ev.clientX:0;
    return {
      move:function(e){
        var dx=e.clientX-startX;
        var step=Math.max(1, maxAmt/120);
        var target=Math.max(1, Math.min(maxAmt, Math.round(baseAmt + dx*step)));
        if(hand && target!==hand.amount) setHandAmount(target);
      },
      end:function(){}
    };
  }
  // ── slide: items in hand are split equally over every cell the finger passes ──
  function mcCellAtPoint(x, y){
    var g=document.getElementById('mcGrid'); if(!g) return -1;
    var cells=g.children; if(cells.length!==9) return -1;
    for(var i=0;i<9;i++){
      var r=cells[i].getBoundingClientRect();
      if(r.width<=0) continue;
      if(x>=r.left && x<=r.right && y>=r.top && y<=r.bottom) return i;
    }
    return -1;
  }
  function slideDistribute(cells){
    if(!hand) return;
    var id=hand.id, amt=hand.amount;
    var targets=[];
    cells.forEach(function(i){
      var c=mgrid[i];
      if(!c || c.id===id || c.qty<=0) targets.push(i);
    });
    if(!targets.length){ toast(t('handFull')); return; }
    if(hand.source==='inv' && id!=='xp-book'){
      amt=Math.min(amt, invCount(id));
      if(amt<=0){ hand=null; hideBubble(); refreshManual(); return; }
      if(!(window.csSpendItem && window.csSpendItem(id, amt))){ toast(t('notEnough')); return; }
    }
    var n=targets.length, base=Math.floor(amt/n), rem=amt%n;
    for(var k=0;k<n;k++){
      var q=base+(k<rem?1:0);
      if(q<=0) continue;
      var i=targets[k], c=mgrid[i];
      if(c && c.id===id) c.qty+=q;
      else mgrid[i]={id:id, qty:q};
    }
    hand=null; gridTapState=null; invTapState=null; hideBubble();
    refreshManual();
  }
  function clearSlideHl(){
    var g=document.getElementById('mcGrid'); if(!g) return;
    for(var i=0;i<g.children.length;i++) g.children[i].classList.remove('hl');
  }
  function mcCellDown(ev, idx, isTouch){
    if(!isTouch && ev.button!==undefined && ev.button!==0 && ev.button!==2) return;
    if(!isTouch && ev.cancelable) ev.preventDefault();
    var isRight=(!isTouch && ev.button===2);
    var sx=ev.clientX, sy=ev.clientY, moved=false, tried=false, adj=null, timer=null, unbind=null;
    var slideCells=[];
    function startAdj(){ tried=true; clearSlideHl(); slideCells=[]; adj=gridAdjustStart(idx, {clientX:sx, clientY:sy}); }
    function onMove(e){
      if(Math.abs(e.clientX-sx)>MOVE_TOL || Math.abs(e.clientY-sy)>MOVE_TOL){
        moved=true;
        if(timer){ clearTimeout(timer); timer=null; }
      }
      if(!tried && !adj && moved && hand){
        var j=mcCellAtPoint(e.clientX, e.clientY);
        if(j>=0 && slideCells.indexOf(j)<0){
          slideCells.push(j);
          var cel=mcCellEl(j); if(cel) cel.classList.add('hl');
        }
      }
      if(adj && adj.move) adj.move(e);
    }
    function onUp(e){
      if(timer){ clearTimeout(timer); timer=null; }
      if(unbind){ unbind(); unbind=null; }
      if(adj){ if(adj.end) adj.end(); adj=null; return; }
      if(tried) return;
      if(moved){
        clearSlideHl();
        if(hand){
          if(slideCells.indexOf(idx)<0) slideCells.unshift(idx);
          slideDistribute(slideCells);
        }
        slideCells=[];
        return;
      }
      if(e && (Math.abs(e.clientX-sx)>MOVE_TOL || Math.abs(e.clientY-sy)>MOVE_TOL)) return;
      gridCellTap(idx);
    }
    unbind=pressListeners(isTouch, onMove, onUp);
    if(isRight) startAdj();
    else timer=setTimeout(function(){ timer=null; if(!moved) startAdj(); }, HOLD_MS);
  }

  function currentMatch(){
    var cells=[]; mgrid.forEach(function(v,i){ if(v&&v.qty>0) cells.push({r:Math.floor(i/3),c:i%3,id:v.id,q:v.qty}); });
    if(!cells.length) return null;
    var key=layoutKey(cells);
    var r=null;
    for(var j=0;j<RECIPES.length;j++){ if(RECIPES[j].layout===key){ r=RECIPES[j]; break; } }
    if(!r) return null;
    // The recipe may sit in any corner: compare the placed cells with the recipe
    // through the offset between their top-left corners.
    var gmr=3, gmc=3, rmr=3, rmc=3;
    cells.forEach(function(c){ gmr=Math.min(gmr,c.r); gmc=Math.min(gmc,c.c); });
    r.grid.forEach(function(rc,i){ if(!rc||rc[0]==='xp') return; rmr=Math.min(rmr,Math.floor(i/3)); rmc=Math.min(rmc,i%3); });
    var dr=gmr-rmr, dc=gmc-rmc;
    var max=Infinity;
    for(var k=0;k<9;k++){
      var rc=r.grid[k]; if(!rc||rc[0]==='xp') continue;
      var rr=Math.floor(k/3)+dr, cc=(k%3)+dc;
      if(rr<0||rr>2||cc<0||cc>2){ max=0; break; }
      var cell=mgrid[rr*3+cc];
      if(!cell||cell.id!==rc[0]){ max=0; break; }
      max=Math.min(max, Math.floor(cell.qty/rc[1]));
    }
    if(!isFinite(max)||max<1) return null;
    return {r:r, max:max, dr:dr, dc:dc};
  }
  function renderManualResult(){
    var icon=document.getElementById('mcResultIcon'), txt=document.getElementById('mcResultTxt'),
        btn=document.getElementById('mcCraftBtn'), ctrl=document.getElementById('mcResultCtrl'),
        qtyEl=document.getElementById('mcQty'), qtyVal=document.getElementById('mcQtyVal'),
        feeEl=document.getElementById('mcCraftFee'), lbl=document.getElementById('mcCraftLbl');
    if(!icon||!txt||!btn) return;
    var m=currentMatch();
    if(!m){
      craftQty=1;
      icon.innerHTML='=';
      txt.innerHTML='<span style="color:#a08060">'+esc(t('noRecipe'))+'</span>';
      btn.style.display='none';
      if(ctrl) ctrl.style.display='none';
      return;
    }
    var r=m.r;
    craftQty=Math.max(1, Math.min(m.max, craftQty));
    var fee=novaCost(r, craftQty);
    if(r.out && r.out.skin){
      icon.innerHTML='🎨';
      txt.innerHTML='<b>'+esc(langPick(METAL_NAMES[r.out.skin])+' '+t('skinFor'))+'</b>'+esc(t('bothColors'))+(craftQty>1?' ×'+craftQty:'');
    } else {
      var q=(r.out.qty||1)*craftQty;
      icon.innerHTML='<img src="'+esc(itemIcon(r.out.id))+'" alt="">';
      txt.innerHTML='<b>'+esc(itemName(r.out.id))+' × '+q+'</b>';
    }
    if(ctrl) ctrl.style.display='flex';
    if(qtyEl) qtyEl.style.display='flex';
    if(qtyVal) qtyVal.textContent=craftQty;
    var minus=document.getElementById('mcQtyMinus'), plus=document.getElementById('mcQtyPlus');
    if(minus) minus.disabled = craftQty<=1;
    if(plus) plus.disabled = craftQty>=m.max;
    var can = invCount('nova')>=fee;
    btn.style.display='flex';
    btn.classList.toggle('ok', can);
    btn.disabled=!can;
    if(feeEl) feeEl.innerHTML='<img src="/icons/items/nova.webp" alt=""><span>'+fee+' '+esc(itemName('nova'))+'</span>';
    if(lbl) lbl.textContent=t('craft');
  }
  window.csCraftQty=function(d){
    var m=currentMatch(); if(!m) return;
    craftQty=Math.max(1, Math.min(m.max, (craftQty||1)+d));
    renderManualResult();
  };
  function refreshManual(){
    if(!document.getElementById('mcGrid')) return;
    var it=document.getElementById('mcInvTitle'); if(it) it.textContent=t('inventory')+(hand?' · '+itemName(hand.id)+' ×'+hand.amount:'');
    var rt=document.getElementById('mcRecTitle'); if(rt) rt.textContent=t('recipes');
    var i1=document.getElementById('mcInvModalTitle'); if(i1) i1.textContent=t('inventory');
    var i2=document.getElementById('mcRecModalTitle'); if(i2) i2.textContent=t('recipes');
    renderManualGrid(); renderManualResult();
    if(isOpen('mcInvModal')){ if(hand && hand.source==='inv') updateInvTabInPlace(); else renderInvTab(); }
    if(isOpen('mcRecModal')) renderRecTab();
    if(isOpen('mcRecipeModal')) renderRecipeModal();
    refreshBubble();
  }
  function refreshCraftsUI(){
    var cs=document.getElementById('craftsScreen');
    if(cs && cs.classList.contains('active')) renderCrafts();
    else if(document.getElementById('mcGrid')) refreshManual();
    try{ if(window.csRenderInventory) window.csRenderInventory(); }catch(e){}
  }
  function closeManual(){
    if(hand) putHandBack();
    else hideBubble();
    closeAllModals();
    var pg=document.getElementById('mcPicker'); if(pg) pg.classList.remove('show');
  }
  window.csManualToggle=function(){ refreshManual(); };
  function unlockedPieces(){ return ['P','R','N','B','Q','K'].filter(function(p){ return !window.isPieceUnlocked || window.isPieceUnlocked(p); }); }
  function openSkinPicker(skinId){
    pickerSkin=skinId;
    var list=unlockedPieces();
    var title=document.getElementById('mcPickerTitle');
    if(title) title.textContent=(list.length? t('choosePiece') : t('noPieces'))+' — '+langPick(METAL_NAMES[skinId])+' '+t('skinFor')+' '+t('bothColors');
    var box=document.getElementById('mcPickerBtns');
    if(box){
      box.innerHTML='';
      list.forEach(function(p){
        var b=document.createElement('button'); b.type='button'; b.className='mcPickPiece'; b.textContent=window.csPieceName?window.csPieceName(p,true):p;
        b.onclick=function(){
          if(window.csUnlockSkin) window.csUnlockSkin(p, skinId);
          toast('✓ '+(window.csPieceName?window.csPieceName(p,false):p)+' — '+langPick(METAL_NAMES[skinId]));
          window.csClosePicker();
          try{ if(window.csCosRefresh) window.csCosRefresh(); }catch(e){}
        };
        box.appendChild(b);
      });
    }
    var pg=document.getElementById('mcPicker'); if(pg) pg.classList.add('show');
  }
  window.csClosePicker=function(){ pickerSkin=null; var pg=document.getElementById('mcPicker'); if(pg) pg.classList.remove('show'); };
  window.csManualCraft=function(){
    var m=currentMatch(); if(!m) return;
    var r=m.r, n=Math.max(1, Math.min(m.max, craftQty));
    var fee=novaCost(r, n);
    if(fee>0 && !(window.csSpendItem && window.csSpendItem('nova', fee))){ toast(t('noNova')); return; }
    if(r.useBook){
      if(gridBookCount()<1){ toast(t('noBook')); return; }
      for(var k=0;k<n;k++){ if(!window.csSpendBookPct || !window.csSpendBookPct(10)){ toast(t('noBook')); return; } }
    }
    // consume only the needed amount from each cell (the recipe can sit in any
    // corner); leftover items go back to the inventory
    var need={};
    for(var ri=0;ri<9;ri++){
      var rc=r.grid[ri]; if(!rc||rc[0]==='xp') continue;
      var idx=(Math.floor(ri/3)+m.dr)*3 + ((ri%3)+m.dc);
      need[idx]=(need[idx]||0)+rc[1]*n;
    }
    var leftover={};
    for(var i=0;i<9;i++){
      var c=mgrid[i]; if(!c||c.qty<=0) continue;
      if(need[i]) c.qty-=need[i];
      if(c.qty>0 && c.id!=='xp-book') leftover[c.id]=(leftover[c.id]||0)+c.qty;
      mgrid[i]=null;
    }
    hand=null; gridTapState=null; invTapState=null; craftQty=1; hideBubble();
    Object.keys(leftover).forEach(function(id){ if(window.csAddItem) window.csAddItem(id, leftover[id]); });
    if(r.out && r.out.skin){ openSkinPicker(r.out.skin); refreshManual(); return; }
    var outId2 = r.out.id;
    var outQty=(r.out.qty||1)*n;
    if(outId2==='bronze-safe'||outId2==='silver-safe'||outId2==='gold-safe'||outId2==='obsidian-safe'){
      try{
        var code2 = (localStorage.getItem('chessstar_acct_code')||'').replace(/^#+/,'').trim();
        fetch('/api/account/parcel/craft-safe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code2,safeId:outId2,qty:outQty})}).then(function(r){return r.json();}).then(function(j){
          if(j && j.ok){ if(window.csInboxReload) window.csInboxReload(); else if(window.csInboxRefresh) window.csInboxRefresh(); }
        }).catch(function(){});
      }catch(e){}
      toast('⏳ '+t('safeCrafting')+': '+itemName(outId2)+(outQty>1?' ×'+outQty:''));
      refreshManual();
      return;
    }
    if(window.csAddItem) window.csAddItem(outId2, outQty);
    toast('✓ '+t('crafted')+': '+itemName(outId2)+(outQty>1?' ×'+outQty:''));
    refreshManual();
  };

  // ── POWER LEVEL (piece detail, right drawer) ──
  var POW_COST=[10,20,30,40,50];       // cost to go from level 0→1, 1→2, ... 4→5
  var POW_KEYS=['totem','potion','totem2','brightPower','emberSlot'];
  var POW_LBL={1:'unlockL1',2:'unlockL2',3:'unlockL3',4:'unlockL4',5:'unlockL5'};
  var POW_ICO={1:'🗿',2:'🧪',3:'🗿',4:'💠',5:'🔥'};
  function syncPowerAccount(){
    var saved=null;
    try{ saved=JSON.parse(localStorage.getItem('chessstar_power_'+ACCT())||'null'); }catch(e){}
    ['P','R','N','B','Q','K'].forEach(function(p){
      window.csPiecePower[p]=(saved && typeof saved[p]==='number') ? Math.max(0,Math.min(5,saved[p])) : 0;
    });
  }
  function savePower(){ try{ localStorage.setItem('chessstar_power_'+ACCT(), JSON.stringify(window.csPiecePower)); }catch(e){} }
  function powerOf(p){ return Math.max(0,Math.min(5, parseInt(window.csPiecePower[p],10)||0)); }
  window.openPowerDrawer=function(){
    try{ if(_csk) _csk(); }catch(e){}
    var cb=document.getElementById('cosBackdrop'); if(cb) cb.classList.remove('show');
  
  syncPowerAccount();
    var d=document.getElementById('powerDrawer'); if(!d) return;
    d.classList.add('open');
    var b=document.getElementById('powerBackdrop'); if(b) b.classList.add('show');
    renderPower();
  };
  window.closePowerDrawer=function(){
    var d=document.getElementById('powerDrawer'); if(d) d.classList.remove('open');
    var b=document.getElementById('powerBackdrop'); if(b) b.classList.remove('show');
  };
  function renderPower(){
    var d=document.getElementById('powerDrawer'); if(!d) return;
    syncPowerAccount();
    var piece=(typeof currentDetailPiece!=='undefined')?currentDetailPiece:'P';
    var lvl=powerOf(piece);
    var tt=document.getElementById('pdwTitle'); if(tt) tt.textContent=t('powerLevel');
    var cl=document.getElementById('pdwClose'); if(cl) cl.textContent='✕';
    var cur=document.getElementById('pdwCur'); if(cur){ cur.textContent=''; cur.style.display='none'; }
    var lad=document.getElementById('pdwLadder');
    if(lad){
      lad.innerHTML='';
      for(var lv=5; lv>=1; lv--){
        var open=lvl>=lv;
        var row=document.createElement('div');
        row.className='pdwRow'+(lvl===lv?' cur':'')+(open?'':' locked');
        row.innerHTML='<div class="pdwLvl">'+lv+'</div><div class="pdwTxt">'+esc(t(POW_LBL[lv]))+'</div><div class="pdwSlot'+(lv===5?' ember':'')+'"><span class="pdwSlotIco">'+POW_ICO[lv]+'</span>'+esc(t(POW_KEYS[lv-1]))+'</div>';
        lad.appendChild(row);
      }
    }
    var costEl=document.getElementById('pdwCost'), btn=document.getElementById('pdwUpBtn');
    if(costEl){ costEl.innerHTML=''; costEl.style.display='none'; }
    if(!btn) return;
    if(lvl>=5){
      btn.style.display='none'; btn.disabled=true; btn.classList.remove('ok');
    } else {
      var cost=POW_COST[lvl];
      var have=invCount('amethyst');
      btn.style.display='';
      btn.innerHTML='<span class="pdwUpAmt"><img src="/icons/items/amethyst.webp" alt=""><span>'+cost+'</span></span><span class="pdwUpLbl">'+esc(t('upgrade'))+'</span>';
      btn.classList.toggle('ok', have>=cost);
      btn.disabled=have<cost;
    }
  }
  window.csPowerUpgrade=function(){
    var piece=(typeof currentDetailPiece!=='undefined')?currentDetailPiece:'P';
    var lvl=powerOf(piece); if(lvl>=5) return;
    var cost=POW_COST[lvl];
    if(!window.csSpendItem || !window.csSpendItem('amethyst', cost)){ toast(t('notEnoughAmethyst')); return; }
    window.csPiecePower[piece]=lvl+1; savePower();
    toast('✓ '+t('upgraded')+': '+(window.csPieceName?window.csPieceName(piece,false):piece)+' — '+t('lvl')+' '+(lvl+1));
    renderPower();
  };
  window.csPowerRefresh=function(){
    var d=document.getElementById('powerDrawer');
    if(d && d.classList.contains('open')) renderPower();
  };

  // ── WRAPPERS (left cosmetics drawer, right power drawer) ──
  var _osk=window.openSkinDrawer, _csk=window.closeSkinDrawer, _opd=window.openPieceDetail, _rpd=window.renderPieceDetail;
  window.openSkinDrawer=function(){
    if(window.closePowerDrawer) window.closePowerDrawer();
    if(_osk) _osk.apply(window, arguments);
    var b=document.getElementById('cosBackdrop'); if(b) b.classList.add('show');
  };
  window.closeSkinDrawer=function(){
    if(_csk) _csk.apply(window, arguments);
    var b=document.getElementById('cosBackdrop'); if(b) b.classList.remove('show');
  };
  window.openPieceDetail=function(){
    if(window.closePowerDrawer) window.closePowerDrawer();
    if(_opd) _opd.apply(window, arguments);
  };
  window.renderPieceDetail=function(){
    if(_rpd) _rpd.apply(window, arguments);
    syncPowerAccount();
  };

  // Leaving Crafts: keep the grid, return the held item to the inventory.
  (function(){
    var _go=window.goTo;
    window.goTo=function(id){
      try{
        var cs=document.getElementById('craftsScreen');
        if(cs && cs.classList.contains('active') && id!=='craftsScreen'){
          if(hand) putHandBack();
          craftCat=null;
          hideBubble();
        }
      }catch(e){}
      return _go.apply(this, arguments);
    };
  })();

  // edge swipe on the piece detail screen: left edge → Cosmetics, right edge → Power Level
  (function(){
    var side=null, sx=0, sy=0;
    document.addEventListener('pointerdown', function(e){
      var scr=document.getElementById('pieceDetailScreen');
      if(!scr || !scr.classList.contains('active')) return;
      var r=scr.getBoundingClientRect(); if(!r.width) return;
      var rel=(e.clientX-r.left)/(r.width/360);
      if(rel<=24) side='left'; else if(rel>=336) side='right'; else side=null;
      sx=e.clientX; sy=e.clientY;
    }, true);
    document.addEventListener('pointerup', function(e){
      if(!side) return;
      var dx=e.clientX-sx, dy=e.clientY-sy, sd=side; side=null;
      if(Math.abs(dy)>70) return;
      if(sd==='left' && dx>34 && window.openSkinDrawer) window.openSkinDrawer();
      if(sd==='right' && dx<-34 && window.openPowerDrawer) window.openPowerDrawer();
    }, true);
  })();

  // Merge items stored on the server account into the local inventory on login
  // (so items added to an account from outside show up in the game).
  (function(){
    function mergeItems(items){
      if(!items || typeof items!=='object') return;
      try{
        var key='chessstar_items_'+ACCT();
        var inv=JSON.parse(localStorage.getItem(key)||'{}')||{};
        var changed=false;
        Object.keys(items).forEach(function(k){
          var n=Math.max(0, parseInt(items[k],10)||0);
          if(!n) return;
          var cur=Math.max(0, parseInt(inv[k],10)||0);
          if(n>cur){ inv[k]=n; changed=true; }
        });
        if(changed) localStorage.setItem(key, JSON.stringify(inv));
        if(window.csGetBooks){
          var want=Math.max(0, parseInt(items['xp-book'],10)||0);
          var arr=window.csGetBooks();
          if(want>arr.length){
            for(var i=arr.length;i<want;i++) arr.push(100);
            window.csSaveBooks(arr); changed=true;
          }
        }
        if(changed){
          try{ if(window.csRenderInventory) window.csRenderInventory(); }catch(e){}
          try{ refreshCraftsUI(); }catch(e){}
        }
      }catch(e){}
    }
    // Used by the Inbox → Package claim of an item parcel.
    window.csMergeServerItems=function(items){
      mergeItems(items);
      try{ if(window.csPushUnlocks) window.csPushUnlocks(); }catch(e){}
    };
    var _aafs=window.applyAccountFromServer;
    window.applyAccountFromServer=function(data){
      if(_aafs) _aafs.apply(this, arguments);
      try{ if(data && data.items) mergeItems(data.items); }catch(e){}
    };
  })();

  // ── CRAFTED SAFE TIMER (Inbox → Package) ──────────────────────────────────
  // Formats milliseconds as a countdown (e.g. 1:05). Returns '' when done.
  window.csSafeTimeLeft=function(ms){
    ms=Math.max(0, Math.floor(Number(ms)||0));
    if(ms<=0) return '';
    var totalSec=Math.ceil(ms/1000);
    var h=Math.floor(totalSec/3600), m=Math.floor((totalSec%3600)/60), sec=totalSec%60;
    if(h>0) return h+':'+(m<10?'0':'')+m+':'+(sec<10?'0':'')+sec;
    return m+':'+(sec<10?'0':'')+sec;
  };
  // Returns true if the parcel is a crafted safe that is ready to open.
  window.csSafeReady=function(p){
    if(!p || p.kind!=='safe-craft') return false;
    var t=Number(p.readyAt)||0;
    return t>0 && Date.now()>=t;
  };

  syncPowerAccount();
})();
