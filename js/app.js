/* NESCAFÉ Moments: interacciones compartidas */
(() => {
  const STORAGE_KEY = 'nescafe-moments-saved-recipes-v2';
  const COLLECTIONS_KEY = 'nescafe-moments-collections-v1';
  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const recipeId = card => card.querySelector('img')?.getAttribute('src')?.split('/').pop() || norm(card.querySelector('h3')?.textContent);
  const recipeCards = [...document.querySelectorAll('.recipe-card:not(.saved-card)')];
  const savedCards = [...document.querySelectorAll('.saved-card')];
  const catalog = new Map();
  recipeCards.forEach(card => {
    const img=card.querySelector('img'), title=card.querySelector('h3');
    if(img && title) catalog.set(recipeId(card), {id:recipeId(card), title:title.textContent.trim(), image:img.getAttribute('src'), meta:[...card.querySelectorAll('.card-meta')].map(x=>x.textContent.trim())});
  });
  savedCards.forEach(card => { const img=card.querySelector('img'), title=card.querySelector('h3'); if(img&&title)catalog.set(recipeId(card),{id:recipeId(card),title:title.textContent.trim(),image:img.getAttribute('src'),meta:[...card.querySelectorAll('.card-meta')].map(x=>x.textContent.trim())}); });
  let saved=[]; try { saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); if(!Array.isArray(saved))saved=[]; } catch {}
  // Persistimos metadata para que Guardados pueda construir cards aunque la receta provenga de otra página.
  saved.forEach(item=>{if(item&&typeof item==='object'&&item.id)catalog.set(item.id,item);});
  if(!saved.length){try{const old=JSON.parse(localStorage.getItem('nescafe-moments-saved-recipes-v1')||'[]');saved=Array.isArray(old)?old:[]}catch{}}
  const savedSet=new Set(saved.map(item=>typeof item==='string'?item:item.id).filter(Boolean));
  let collections=[]; try { collections=JSON.parse(localStorage.getItem(COLLECTIONS_KEY)||'[]'); if(!Array.isArray(collections))collections=[]; } catch {}
  const persistCollections=()=>localStorage.setItem(COLLECTIONS_KEY,JSON.stringify(collections));
  let activeCollection=null;
  const persist=()=>localStorage.setItem(STORAGE_KEY,JSON.stringify([...savedSet].map(id=>catalog.get(id)||{id,title:id,image:'',meta:[]})));
  const savedPage=document.querySelector('.saved-grid');
  function makeSavedCard(data){
    const template=savedCards[0]; if(!template)return null;
    const card=template.cloneNode(true); card.hidden=false;
    const img=card.querySelector('img'); if(img){img.src=data.image;img.alt=data.title;}
    card.querySelector('h3').textContent=data.title;
    const meta=card.querySelectorAll('.card-meta'); if(data.meta?.length) data.meta.forEach((m,i)=>{if(meta[i])meta[i].textContent=m;});
    return card;
  }
  const collectionGrid=document.querySelector('.saved-collections');
  const collectionDetail=document.querySelector('.saved-collection-detail');
  function renderCollectionDetail(){
    if(!collectionDetail)return;
    const collection=collections.find(c=>c.id===activeCollection); if(!collection){collectionDetail.hidden=true;return;}
    collectionDetail.hidden=false; collectionDetail.innerHTML='';
    const head=document.createElement('div');head.className='collection-detail-head';
    const back=document.createElement('button');back.className='collection-back';back.type='button';back.textContent='← Todas las colecciones';back.dataset.collectionBack='';
    const title=document.createElement('h2');title.textContent=collection.name;
    const actions=document.createElement('div');actions.className='collection-detail-actions';
    const rename=document.createElement('button');rename.type='button';rename.dataset.collectionRename=collection.id;rename.textContent='Renombrar';
    const del=document.createElement('button');del.type='button';del.dataset.collectionDelete=collection.id;del.textContent='Eliminar colección';
    actions.append(rename,del);head.append(back,title,actions);collectionDetail.append(head);
    const grid=document.createElement('div');grid.className='saved-grid collection-recipes-grid';
    collection.recipeIds.forEach(id=>{const data=catalog.get(id);if(data){const card=makeSavedCard(data);if(card){card.dataset.collectionRecipe=id;const mark=card.querySelector('.saved-bookmark');if(mark){mark.textContent='×';mark.classList.add('collection-remove');mark.setAttribute('aria-label','Quitar de colección');}grid.append(card);}}});
    const empty=document.createElement('p');empty.className='saved-empty-message';empty.textContent='Esta colección aún no tiene recetas.';empty.hidden=grid.children.length>0;collectionDetail.append(grid,empty);
  }
  function collectionCover(c){
    if(c.coverImage) return `<img class="collection-custom-cover" src="${c.coverImage}" alt="Portada de ${escapeHTML(c.name)}">`;
    const imgs=(c.recipeIds||[]).map(id=>catalog.get(id)?.image).filter(Boolean).slice(0,4);
    if(!imgs.length) return '<span class="collection-cover-empty">☕</span>';
    return `<div class="collection-cover-mosaic ${imgs.length===1?'is-single':''}">${imgs.map(src=>`<img src="${src}" alt="">`).join('')}</div>`;
  }
  function renderCollections(){
    if(!collectionGrid)return;
    collectionGrid.innerHTML='';
    collections.forEach(c=>{
      const card=document.createElement('article');card.className='collection-card';
      const cover=document.createElement('a');cover.className='collection-cover';cover.href=`coleccion.html?id=${encodeURIComponent(c.id)}`;cover.innerHTML=collectionCover(c);
      const info=document.createElement('div');info.className='collection-card-info';
      const title=document.createElement('h3');title.textContent=c.name;
      const count=document.createElement('p');count.textContent=`${(c.recipeIds||[]).length} ${(c.recipeIds||[]).length===1?'receta':'recetas'}`;
      const open=document.createElement('a');open.className='collection-open-link';open.href=`coleccion.html?id=${encodeURIComponent(c.id)}`;open.textContent='Abrir colección →';
      info.append(title,count,open);card.append(cover,info);collectionGrid.append(card);
    });
    collectionGrid.hidden=collections.length===0||activeSavedTab()!=='collections';
    renderCollectionDetail();
  }
  function activeSavedTab(){return document.querySelector('.saved-tab.is-active')?.dataset.savedTab || 'recipes';}
  function renderSaved(){
    if(!savedPage)return;
    const tab=activeSavedTab();
    const idsInCollections=new Set(collections.flatMap(c=>c.recipeIds||[]));
    savedPage.querySelectorAll('.saved-card').forEach(c=>c.remove());
    const visibleIds=[...savedSet].filter(id=>!idsInCollections.has(id));
    visibleIds.forEach(id=>{const data=catalog.get(id);if(data){const c=makeSavedCard(data);if(c)savedPage.append(c);}});
    let message=savedPage.querySelector('[data-empty-saved]'); if(!message){message=document.createElement('p');message.dataset.emptySaved='';message.className='saved-empty-message';savedPage.append(message);}
    message.textContent='Aún no tienes recetas guardadas fuera de tus colecciones.';message.hidden=visibleIds.length>0;
    savedPage.hidden=tab!=='recipes';
    if(collectionGrid){collectionGrid.hidden=tab!=='collections'||collections.length===0;}
    if(collectionDetail)collectionDetail.hidden=true;
    renderCollections();
  }
  const collectionPage=document.querySelector('[data-collection-page]');
  if(collectionPage){
    const id=new URLSearchParams(location.search).get('id');
    const collection=collections.find(c=>c.id===id);
    if(!collection){collectionPage.innerHTML='<div class="collection-page-empty"><h1>Colección no encontrada</h1><a href="guardados.html">Volver a Guardados</a></div>';}
    else{
      const hero=document.createElement('section');hero.className='collection-page-hero';
      hero.innerHTML=`<a class="collection-page-back" href="guardados.html">← Volver a Guardados</a><div class="collection-page-cover">${collectionCover(collection)}</div><div class="collection-page-heading"><span>NESCAFÉ MOMENTS · COLECCIÓN</span><h1>${escapeHTML(collection.name)}</h1><p>${collection.recipeIds.length} ${collection.recipeIds.length===1?'receta':'recetas'}</p><div class="collection-page-actions"><label class="collection-cover-upload">Cambiar portada<input type="file" accept="image/*" hidden></label><button type="button" data-page-rename>Renombrar</button><button type="button" data-page-delete>Eliminar</button></div></div>`;
      const grid=document.createElement('div');grid.className='saved-grid collection-page-grid';
      collection.recipeIds.forEach(recipe=>{const data=catalog.get(recipe);if(data){const card=makeSavedCard(data);if(card){card.dataset.collectionRecipe=recipe;const mark=card.querySelector('.saved-bookmark');if(mark){mark.textContent='×';mark.classList.add('collection-remove');mark.setAttribute('aria-label','Quitar de colección');}grid.append(card);}}});
      const empty=document.createElement('p');empty.className='saved-empty-message';empty.textContent='Esta colección aún no tiene recetas.';empty.hidden=grid.children.length>0;
      collectionPage.append(hero,grid,empty);
      hero.querySelector('input[type=file]').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{collection.coverImage=reader.result;persistCollections();hero.querySelector('.collection-page-cover').innerHTML=collectionCover(collection);};reader.readAsDataURL(file);});
      hero.querySelector('[data-page-rename]').addEventListener('click',()=>{const name=prompt('Nuevo nombre de la colección:',collection.name);if(name?.trim()){collection.name=name.trim();persistCollections();location.reload();}});
      hero.querySelector('[data-page-delete]').addEventListener('click',()=>{if(confirm(`¿Eliminar la colección "${collection.name}"? Las recetas seguirán en Guardados.`)){collections=collections.filter(c=>c.id!==collection.id);persistCollections();location.href='guardados.html';}});
      grid.addEventListener('click',e=>{const remove=e.target.closest('.collection-remove');if(!remove)return;const card=remove.closest('.saved-card');collection.recipeIds=collection.recipeIds.filter(x=>x!==card.dataset.collectionRecipe);persistCollections();card.remove();const count=hero.querySelector('.collection-page-heading p');count.textContent=`${collection.recipeIds.length} ${collection.recipeIds.length===1?'receta':'recetas'}`;empty.hidden=grid.children.length>0;hero.querySelector('.collection-page-cover').innerHTML=collectionCover(collection);});
    }
  }
  function ensureSaveModal(){
    if(document.querySelector('.save-modal-overlay'))return document.querySelector('.save-modal-overlay');
    const overlay=document.createElement('div');overlay.className='save-modal-overlay';overlay.hidden=true;
    overlay.innerHTML='<section class="save-modal" role="dialog" aria-modal="true" aria-labelledby="save-modal-title"><button type="button" class="save-modal-close" aria-label="Cerrar">×</button><div class="save-modal-content"></div></section>';
    document.body.append(overlay);return overlay;
  }
  let pendingRecipe=null;
  function openSaveModal(id){pendingRecipe=id;const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');const already=savedSet.has(id);
    content.innerHTML=`<span class="save-modal-kicker">NESCAFÉ MOMENTS</span><h2 id="save-modal-title">${already?'Organiza tu receta':'Guardar receta'}</h2><p>Guarda esta receta en tus favoritos o agrégala a una colección para encontrarla fácilmente.</p><div class="save-modal-options"><button type="button" class="save-option" data-save-general><span class="save-option-icon">♡</span><span><strong>Mis recetas guardadas</strong><small>Guardar en favoritos generales</small></span><span class="save-option-arrow">→</span></button>${collections.map(c=>`<button type="button" class="save-option" data-save-collection="${c.id}"><span class="save-option-icon">▤</span><span><strong>${escapeHTML(c.name)}</strong><small>${c.recipeIds.length} ${c.recipeIds.length===1?'receta':'recetas'}</small></span><span class="save-option-arrow">→</span></button>`).join('')}<button type="button" class="save-option save-option-create" data-create-collection><span class="save-option-icon">+</span><span><strong>Crear una colección</strong><small>Organiza recetas por ocasión, sabor o momento</small></span><span class="save-option-arrow">→</span></button></div>`;
    overlay.hidden=false;document.body.classList.add('modal-open');overlay.querySelector('.save-modal-close').focus();
  }
  function escapeHTML(str){return String(str).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function closeSaveModal(){const overlay=document.querySelector('.save-modal-overlay');if(overlay)overlay.hidden=true;document.body.classList.remove('modal-open');pendingRecipe=null;}
  function showCreateCollectionModal(){const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');content.innerHTML='<span class="save-modal-kicker">NUEVA COLECCIÓN</span><h2 id="save-modal-title">Crear una colección</h2><p>Elige un nombre para agrupar tus recetas favoritas.</p><form class="collection-create-form"><label for="collection-name-input">Nombre de la colección</label><input id="collection-name-input" maxlength="40" placeholder="Ej. Cafés para la mañana" required><div class="collection-create-actions"><button type="button" class="collection-cancel">Cancelar</button><button type="submit" class="collection-submit">Crear colección</button></div></form>';content.querySelector('input').focus();}
  function createCollection(name,addCurrent=true){const trimmed=name.trim();if(!trimmed)return;const c={id:'collection-'+Date.now(),name:trimmed,recipeIds:[]};if(addCurrent&&pendingRecipe){if(!savedSet.has(pendingRecipe))savedSet.add(pendingRecipe);c.recipeIds.push(pendingRecipe);persist();updateButtons();}collections.push(c);persistCollections();closeSaveModal();renderCollections();}
  function updateButtons(){
    document.querySelectorAll('.bookmark-button').forEach(btn=>{const card=btn.closest('.recipe-card');if(!card)return;const active=savedSet.has(recipeId(card));btn.classList.toggle('is-saved',active);btn.setAttribute('aria-pressed',String(active));btn.setAttribute('aria-label',active?'Quitar de guardados':'Guardar receta');});
    if(savedPage)renderSaved();
  }
  updateButtons();
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSaveModal();});
  function recipeCategory(card,term){
    const text=norm(card.textContent+' '+(card.querySelector('img')?.alt||'')+' '+(card.querySelector('img')?.src||''));
    if(term==='todos')return true;
    if(term.includes('fria'))return /frio|fria|iced|ice|cold|shaken|frappe/.test(text);
    if(term.includes('caliente'))return /caliente|latte|cappuccino|capuccino|macchiato|moka|espresso|dirty chai/.test(text)&&!/iced|ice|frio|fria/.test(text);
    if(term.includes('dulce'))return /chocolate|vainilla|miel|coco|galleta|caramelo|blueberry|dulce|moka/.test(text);
    if(term.includes('temporada'))return /temporada|spiced|mezcalero|navidad|otoñ|invierno/.test(text);
    if(term.includes('tendencia'))return /dalgona|matcha|vietnamita|dirty|shaken|moka|frappe/.test(text);
    if(term.includes('rapida'))return /[0-5] min/.test(text);
    return text.includes(term);
  }
  let recipeFilterTerm='', recipeFilterCategory='';
  let unifiedPanel=null;
  if(document.querySelector('.recipes-page')){
    unifiedPanel=document.createElement('section'); unifiedPanel.className='recipes-panel recipes-unified-results'; unifiedPanel.hidden=true;
    unifiedPanel.innerHTML='<div class="section-heading section-heading__content"><h2>Resultados</h2></div><div class="recipe-grid recipe-grid__items"></div><p class="recipes-no-results" hidden>No encontramos recetas con esos filtros.</p>';
    const firstPanel=document.querySelector('.recipes-panel'); if(firstPanel)firstPanel.parentNode.insertBefore(unifiedPanel,firstPanel);
  }
  function filterRecipes(term='',category=''){
    recipeFilterTerm=norm(term);recipeFilterCategory=norm(category);
    if(unifiedPanel){
      const active=!!recipeFilterTerm||!!recipeFilterCategory;
      const grid=unifiedPanel.querySelector('.recipe-grid');grid.innerHTML='';
      const matched=recipeCards.filter(card=>(!recipeFilterTerm||norm(card.textContent+' '+(card.querySelector('img')?.alt||'')).includes(recipeFilterTerm))&&(!recipeFilterCategory||recipeCategory(card,recipeFilterCategory)));
      matched.forEach(card=>grid.append(card.cloneNode(true)));
      unifiedPanel.hidden=!active;unifiedPanel.querySelector('.recipes-no-results').hidden=!active||matched.length>0;
      document.querySelectorAll('.recipes-panel:not(.recipes-unified-results)').forEach(panel=>panel.hidden=active);
      if(active){const h=unifiedPanel.querySelector('h2');h.textContent=recipeFilterCategory?'Recetas '+category: 'Resultados de búsqueda';}
    } else {
      recipeCards.forEach(card=>card.hidden=!( (!recipeFilterTerm||norm(card.textContent).includes(recipeFilterTerm)) && (!recipeFilterCategory||recipeCategory(card,recipeFilterCategory)) ));
      const panels=[...document.querySelectorAll('.recipes-panel')]; panels.forEach(panel=>{const visible=[...panel.querySelectorAll('.recipe-card:not(.saved-card)')].some(c=>!c.hidden);panel.hidden=!visible;});
    }
  }
  function filterProducts(term='',category=''){
    document.querySelectorAll('.products-card').forEach(card=>{
      const text=norm(card.textContent+' '+(card.querySelector('img')?.alt||'')+' '+(card.querySelector('img')?.src||''));
      let match=true;
      if(category&&category!=='todos'){
        const rules={'clasicos':/clasico|classic|dolca|black|decaf/,'cafeteria':/gold|espresso|expresso|ice-roast|olla|cafeteria/,'sabores':/vainilla|caramelo|avellana|moca|chocolate|mocha/,'instantaneos':/instant|clasico|dolca|decaf|black/,'alternativas':/alternativ|ice|plant|brazil|colombia/};
        match=(rules[category]||new RegExp(category)).test(text);
      }
      card.hidden=!(match&&(!term||text.includes(term)));
    });
  }
  document.addEventListener('submit',e=>{const form=e.target.closest('.collection-create-form');if(form){e.preventDefault();createCollection(form.querySelector('input').value,true);}});
  document.addEventListener('click',e=>{
    const bookmark=e.target.closest('.bookmark-button');if(bookmark){const card=bookmark.closest('.recipe-card');if(!card)return;const id=recipeId(card);const img=card.querySelector('img'),title=card.querySelector('h3');if(img&&title)catalog.set(id,{id,title:title.textContent.trim(),image:img.getAttribute('src'),meta:[...card.querySelectorAll('.card-meta')].map(x=>x.textContent.trim())});if(savedSet.has(id)){savedSet.delete(id);collections.forEach(c=>c.recipeIds=c.recipeIds.filter(x=>x!==id));persistCollections();persist();updateButtons();}else openSaveModal(id);return;}
    const savedMark=e.target.closest('.saved-bookmark');if(savedMark){const card=savedMark.closest('.saved-card');if(card){savedSet.delete(recipeId(card));persist();renderSaved();updateButtons();}return;}
    const cat=e.target.closest('.recipe-category');if(cat){e.preventDefault();}
    const prodCat=e.target.closest('.products-category');if(prodCat){document.querySelectorAll('.products-category').forEach(b=>b.classList.remove('is-active'));prodCat.classList.add('is-active');filterProducts('',norm(prodCat.textContent));}
    const modalClose=e.target.closest('.save-modal-close');if(modalClose){closeSaveModal();return;}
    if(e.target.classList.contains('save-modal-overlay')){closeSaveModal();return;}
    const saveGeneral=e.target.closest('[data-save-general]');if(saveGeneral&&pendingRecipe){savedSet.add(pendingRecipe);collections.forEach(c=>c.recipeIds=(c.recipeIds||[]).filter(id=>id!==pendingRecipe));persistCollections();persist();updateButtons();closeSaveModal();return;}
    const saveToCollection=e.target.closest('[data-save-collection]');if(saveToCollection&&pendingRecipe){const c=collections.find(x=>x.id===saveToCollection.dataset.saveCollection);if(c&&!c.recipeIds.includes(pendingRecipe))c.recipeIds.push(pendingRecipe);savedSet.add(pendingRecipe);persist();persistCollections();updateButtons();closeSaveModal();return;}
    if(e.target.closest('[data-create-collection]')){showCreateCollectionModal();return;}
    if(e.target.closest('.collection-cancel')){openSaveModal(pendingRecipe);return;}
    const createForm=e.target.closest('.collection-create-form');if(createForm){e.preventDefault();createCollection(createForm.querySelector('input').value,true);return;}
    const openCollection=e.target.closest('[data-collection-open]');if(openCollection){location.href=`coleccion.html?id=${encodeURIComponent(openCollection.dataset.collectionOpen)}`;return;}
    if(e.target.closest('[data-collection-back]')){activeCollection=null;renderCollections();if(collectionGrid)collectionGrid.hidden=false;return;}
    const removeCollectionRecipe=e.target.closest('.collection-remove');if(removeCollectionRecipe){const card=removeCollectionRecipe.closest('.saved-card');const id=card?.dataset.collectionRecipe;const c=collections.find(x=>x.id===activeCollection);if(c&&id){c.recipeIds=c.recipeIds.filter(x=>x!==id);persistCollections();renderCollectionDetail();}return;}
    const renameCollection=e.target.closest('[data-collection-rename]');if(renameCollection){const c=collections.find(x=>x.id===renameCollection.dataset.collectionRename);if(c){const name=prompt('Nuevo nombre de la colección:',c.name);if(name?.trim()){c.name=name.trim();persistCollections();renderCollections();}}return;}
    const deleteCollection=e.target.closest('[data-collection-delete]');if(deleteCollection){const c=collections.find(x=>x.id===deleteCollection.dataset.collectionDelete);if(c&&confirm(`¿Eliminar la colección "${c.name}"? Las recetas seguirán en Guardados.`)){collections=collections.filter(x=>x.id!==c.id);activeCollection=null;persistCollections();renderCollections();if(collectionGrid)collectionGrid.hidden=false;}return;}
    const createCollectionBtn=e.target.closest('[data-create-collection]');if(createCollectionBtn){pendingRecipe=null;showCreateCollectionModal();return;}
    const tab=e.target.closest('.saved-tab');if(tab){document.querySelectorAll('.saved-tab').forEach(t=>{t.classList.toggle('is-active',t===tab);t.setAttribute('aria-selected',String(t===tab));});activeCollection=null;renderSaved();}
    const missionTab=e.target.closest('.mission-tab');if(missionTab){const tabs=[...document.querySelectorAll('.mission-tab')];tabs.forEach(t=>t.classList.toggle('is-selected',t===missionTab));showMissions(missionTab.textContent.trim());}
  });
  document.querySelectorAll('.recipe-search input[type=search], .search-form input[type=search]').forEach(input=>input.addEventListener('input',()=>filterRecipes(norm(input.value),recipeFilterCategory)));
  document.querySelectorAll('.recipe-category').forEach(cat=>cat.addEventListener('click',()=>{document.querySelectorAll('.recipe-search input[type=search], .search-form input[type=search]').forEach(i=>i.value='');filterRecipes('',norm(cat.querySelector('h2')?.textContent));}));
  document.querySelectorAll('.products-search input[type=search], .products-search input').forEach(input=>input.addEventListener('input',()=>filterProducts(norm(input.value))));
  document.querySelectorAll('form[role=search], .recipe-search').forEach(form=>form.addEventListener('submit',e=>e.preventDefault()));
  document.querySelectorAll('button[type=reset]').forEach(btn=>btn.addEventListener('click',()=>{btn.closest('form')?.querySelectorAll('input[type=search]').forEach(i=>i.value='');filterRecipes();filterProducts();document.querySelectorAll('.recipes-panel:not(.recipes-unified-results)').forEach(p=>p.hidden=false);if(unifiedPanel)unifiedPanel.hidden=true;document.querySelectorAll('.products-card').forEach(c=>c.hidden=false);}));
  // Cambio de misiones: listas de ejemplo por periodo, sin tocar el estilo de las tarjetas.
  const missionContent={
    'diarias':['Prueba una receta diferente|0/1|500','Explora 5 recetas nuevas|3/5|70','Prepara 3 cafés|2/3|100','Prepara 1 café frío|1/1||completed'],
    'semanales':['Guarda 3 recetas favoritas|1/3|150','Explora 10 recetas|4/10|250','Prepara café en 3 días diferentes|1/3|300'],
    'mensuales':['Explora 20 recetas durante el mes|6/20|800','Guarda 10 recetas favoritas|2/10|500','Prepara cafés en 10 días distintos|3/10|600'],
    'temporada':['Prueba una receta de temporada|0/1|200','Descubre 3 bebidas festivas|0/3|300','Guarda tu receta de temporada favorita|0/1|150']
  };
  // Conservamos las tarjetas originales como plantilla para no sustituir sus iconos ni estilos.
  const missionList=document.querySelector('.mission-list-featured');
  const missionTemplate=missionList?.querySelector('.mission-card')?.cloneNode(true);
  const completedTemplate=missionList?.querySelector('.mission-card.is-completed')?.cloneNode(true);
  function showMissions(label){
    const key=norm(label);
    const list=document.querySelector('.mission-list-featured');
    if(!list||!missionTemplate)return;
    const items=missionContent[key]||missionContent.diarias;
    const fragment=document.createDocumentFragment();
    items.forEach(item=>{
      const [name,progress,reward,,status]=item.split('|');
      const completed=status==='completed';
      const card=(completed&&completedTemplate?completedTemplate:missionTemplate).cloneNode(true);
      card.classList.toggle('is-completed',completed);
      const title=card.querySelector('.mission-card-content h4');
      const progressText=card.querySelector('.mission-card-content p');
      const progressBar=card.querySelector('.mission-progress span');
      if(title)title.textContent=name;
      if(progressText)progressText.textContent=progress;
      if(progressBar){
        const values=progress.split('/').map(Number);
        const pct=values.length===2&&values[1]>0?Math.min(100,Math.round(values[0]/values[1]*100)):0;
        progressBar.style.width=pct+'%';
      }
      const rewardEl=card.querySelector('.mission-reward');
      if(reward){
        if(rewardEl){rewardEl.textContent='XP '+reward;}
        else {const badge=document.createElement('strong');badge.className='mission-reward';badge.textContent='XP '+reward;card.append(badge);}
      }else if(rewardEl){rewardEl.remove();}
      if(!completed)card.querySelector('.mission-status-icon')?.remove();
      fragment.append(card);
    });
    list.replaceChildren(fragment);
    const heading=document.querySelector('.mission-heading-row h3');
    if(heading)heading.textContent='Misiones '+label.toLowerCase();
  }
  const edit=document.querySelector('.profile-edit');if(edit)edit.addEventListener('click',()=>{const nameEl=document.querySelector('.user-name, .profile-name, h1');if(!nameEl)return;const current=localStorage.getItem('nescafe-profile-name')||nameEl.textContent.trim();const next=prompt('¿Cómo te gustaría que te llamemos?',current);if(next?.trim()){localStorage.setItem('nescafe-profile-name',next.trim());document.querySelectorAll('.user-name').forEach(el=>el.textContent=next.trim());nameEl.textContent=next.trim();}});
  const name=localStorage.getItem('nescafe-profile-name');if(name)document.querySelectorAll('.user-name').forEach(el=>el.textContent=name);
  document.addEventListener('click', event => {
    const link = event.target.closest('.recipe-card .card-link');
    if (!link || !window.NESCAFE_RECIPES) return;
    const filename = link.closest('.recipe-card')?.querySelector('img')?.getAttribute('src')?.split('/').pop()?.toLowerCase();
    const match = window.NESCAFE_RECIPES.find(recipe => recipe.image.split('/').pop().toLowerCase() === filename);
    if (match) { event.preventDefault(); location.href = `receta.html?id=${encodeURIComponent(match.id)}`; }
  });
  // Enlaza cada tarjeta con la plantilla dinámica de detalle de receta.
  if (window.NESCAFE_RECIPES) {
    const recipeByImage = new Map(window.NESCAFE_RECIPES.map(recipe => [recipe.image.split('/').pop().toLowerCase(), recipe.id]));
    document.querySelectorAll('.recipe-card').forEach(card => {
      const image = card.querySelector('img')?.getAttribute('src')?.split('/').pop()?.toLowerCase();
      const id = recipeByImage.get(image);
      const link = card.querySelector('.card-link');
      if (id && link) link.href = `receta.html?id=${encodeURIComponent(id)}`;
    });
  }
  updateButtons();
})();

/* Navegación universal a detalle de producto: cualquier zona de una card funciona. */
(() => {
  const products = window.NESCAFE_PRODUCTS || [];
  if (!products.length) return;
  const normalize = value => (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const byImage = image => {
    const filename = (image || '').split('/').pop();
    return products.find(item => item.image.split('/').pop() === filename || (item.gallery || []).some(src => src.split('/').pop() === filename));
  };
  const resolveCard = card => {
    const img = card.querySelector('img');
    let product = byImage(img?.getAttribute('src') || img?.src);
    if (!product) {
      const title = normalize(card.querySelector('h2,h3,strong')?.textContent || card.textContent);
      product = products.find(item => normalize(item.title) === title || title.includes(normalize(item.title)));
    }
    return product;
  };
  document.querySelectorAll('.products-card, .product-card, .recipe-product-card').forEach(card => {
    const product = resolveCard(card);
    if (!product) return;
    card.dataset.productId = product.id;
    card.classList.add('is-product-link');
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Ver detalle de ${product.title}`);
    card.querySelectorAll('a').forEach(link => { link.href = `producto-detalle.html?id=${encodeURIComponent(product.id)}`; });
  });
  document.addEventListener('click', event => {
    const card = event.target.closest('.products-card, .product-card, .recipe-product-card');
    if (!card?.dataset.productId) return;
    const product = products.find(item => item.id === card.dataset.productId);
    if (!product) return;
    if (event.target.closest('a')) {
      const anchor = event.target.closest('a');
      if (anchor.getAttribute('href')?.startsWith('producto-detalle.html')) return;
    }
    location.href = `producto-detalle.html?id=${encodeURIComponent(product.id)}`;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.products-card, .product-card, .recipe-product-card');
    if (card?.dataset.productId && event.target === card) {
      event.preventDefault();
      location.href = `producto-detalle.html?id=${encodeURIComponent(card.dataset.productId)}`;
    }
  });
})();

/* El CTA del detalle de producto abre el catálogo de recetas filtrado por ese producto. */
(() => {
  const productId = new URLSearchParams(location.search).get('producto');
  const products = window.NESCAFE_PRODUCTS || [];
  const recipes = window.NESCAFE_RECIPES || [];
  if (!productId || !products.length || !recipes.length) return;
  const product = products.find(item => item.id === productId);
  if (!product) return;
  const productImage = product.image.split('/').pop();
  const matchingIds = new Set(recipes.filter(recipe => (recipe.productImage || '').split('/').pop() === productImage).map(recipe => recipe.id));
  const cards = [...document.querySelectorAll('.recipe-card:not(.saved-card)')];
  cards.forEach(card => {
    const link = card.querySelector('a[href*="receta.html"]');
    const id = new URL(link?.href || location.href).searchParams.get('id');
    card.hidden = !matchingIds.has(id);
  });
  document.querySelectorAll('.recipes-panel').forEach(panel => {
    const visible = [...panel.querySelectorAll('.recipe-card:not(.saved-card)')].some(card => !card.hidden);
    panel.hidden = !visible;
  });
  const heading = document.createElement('p');
  heading.className = 'product-recipes-filter-note';
  heading.textContent = `Recetas que puedes preparar con ${product.title}`;
  const main = document.querySelector('.recipes-page');
  if (main) main.prepend(heading);
})();
