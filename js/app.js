/* NESCAFÉ Moments: interacciones compartidas */
(() => {
  const STORAGE_KEY = 'nescafe-moments-saved-recipes-v2';
  const COLLECTIONS_KEY = 'nescafe-moments-collections-v1';
  const CATALOG_KEY = 'nescafe-moments-recipe-catalog-v1';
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
  try { const storedCatalog=JSON.parse(localStorage.getItem(CATALOG_KEY)||'[]'); if(Array.isArray(storedCatalog))storedCatalog.forEach(item=>{if(item&&typeof item.id==='string'&&item.title)catalog.set(item.id,item);}); } catch {}
  const persistCatalog=()=>{try{localStorage.setItem(CATALOG_KEY,JSON.stringify([...catalog.values()]));return true;}catch(error){console.error('No fue posible guardar el catálogo de recetas:',error);return false;}};
  let saved=[]; try { saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); if(!Array.isArray(saved))saved=[]; } catch {}
  // Persistimos metadata para que Guardados pueda construir cards aunque la receta provenga de otra página.
  saved.forEach(item=>{if(item&&typeof item==='object'&&item.id)catalog.set(item.id,item);});
  if(!saved.length){try{const old=JSON.parse(localStorage.getItem('nescafe-moments-saved-recipes-v1')||'[]');saved=Array.isArray(old)?old:[]}catch{}}
  const savedSet=new Set(saved.map(item=>typeof item==='string'?item:item.id).filter(Boolean));
  let collections=[];
  try {
    const storedCollections=JSON.parse(localStorage.getItem(COLLECTIONS_KEY)||'[]');
    if(Array.isArray(storedCollections)) collections=storedCollections
      .filter(c=>c&&typeof c==='object'&&typeof c.id==='string'&&typeof c.name==='string')
      .map(c=>({...c,name:c.name.trim(),recipeIds:[...new Set((Array.isArray(c.recipeIds)?c.recipeIds:[]).filter(id=>typeof id==='string'))]}))
      .filter(c=>c.name);
  } catch { collections=[]; }
  const persistCollections=()=>{ try { localStorage.setItem(COLLECTIONS_KEY,JSON.stringify(collections)); return true; } catch (error) { console.error('No fue posible guardar las colecciones:',error); return false; } };
  let activeCollection=null;
  const persist=()=>{ try { localStorage.setItem(STORAGE_KEY,JSON.stringify([...savedSet].map(id=>catalog.get(id)||{id,title:id,image:'',meta:[]}))); return true; } catch(error) { console.error('No fue posible guardar las recetas:',error); return false; } };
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
      const menuWrap=document.createElement('div');menuWrap.className='collection-card-menu';
      const menuButton=document.createElement('button');menuButton.type='button';menuButton.className='collection-menu-trigger';menuButton.dataset.collectionMenuToggle=c.id;menuButton.setAttribute('aria-label',`Opciones de ${c.name}`);menuButton.setAttribute('aria-expanded','false');menuButton.innerHTML='<span aria-hidden="true">⋮</span>';
      const menu=document.createElement('div');menu.className='collection-menu';menu.hidden=true;menu.setAttribute('role','menu');
      const rename=document.createElement('button');rename.type='button';rename.dataset.collectionRename=c.id;rename.setAttribute('role','menuitem');rename.innerHTML='<span aria-hidden="true">✎</span> Renombrar';
      const changeCover=document.createElement('label');changeCover.className='collection-menu-upload';changeCover.setAttribute('role','menuitem');changeCover.innerHTML='<span aria-hidden="true">▧</span> Cambiar portada<input type="file" accept="image/*" hidden data-collection-cover="'+escapeHTML(c.id)+'">';
      const del=document.createElement('button');del.type='button';del.className='is-danger';del.dataset.collectionDelete=c.id;del.setAttribute('role','menuitem');del.innerHTML='<span aria-hidden="true">⌫</span> Eliminar';
      menu.append(rename,changeCover,del);menuWrap.append(menuButton,menu);
      const info=document.createElement('div');info.className='collection-card-info';
      const title=document.createElement('h3');title.textContent=c.name;
      const count=document.createElement('p');count.textContent=`${(c.recipeIds||[]).length} ${(c.recipeIds||[]).length===1?'receta':'recetas'}`;
      const open=document.createElement('a');open.className='collection-open-link';open.href=`coleccion.html?id=${encodeURIComponent(c.id)}`;open.textContent='Abrir colección →';
      info.append(title,count,open);card.append(cover,menuWrap,info);collectionGrid.append(card);
    });
    const createCard=document.createElement('button');
    createCard.type='button';createCard.className='collection-create-card';createCard.dataset.createEmptyCollection='';
    createCard.innerHTML='<span class="collection-create-plus" aria-hidden="true">+</span><strong>Crear colección</strong><span>Organiza tus recetas por ocasión o momento</span>';
    collectionGrid.append(createCard);
    collectionGrid.hidden=activeSavedTab()!=='collections';
    renderCollectionDetail();
  }
  function activeSavedTab(){return document.querySelector('.saved-tab.is-active')?.dataset.savedTab || 'recipes';}
  function renderSaved(){
    if(!savedPage)return;
    const tab=activeSavedTab();
    savedPage.querySelectorAll('.saved-card').forEach(c=>c.remove());
    const visibleIds=[...savedSet];
    visibleIds.forEach(id=>{const data=catalog.get(id);if(data){const c=makeSavedCard(data);if(c)savedPage.append(c);}});
    let message=savedPage.querySelector('[data-empty-saved]'); if(!message){message=document.createElement('p');message.dataset.emptySaved='';message.className='saved-empty-message';savedPage.append(message);}
    message.textContent='Aún no tienes recetas en Guardados.';message.hidden=visibleIds.length>0;
    savedPage.hidden=tab!=='recipes';
    if(collectionGrid){collectionGrid.hidden=tab!=='collections';}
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
      hero.innerHTML=`<a class="collection-page-back" href="guardados.html">← Volver a Guardados</a><div class="collection-page-cover">${collectionCover(collection)}</div><div class="collection-page-heading"><span>NESCAFÉ MOMENTS · COLECCIÓN</span><h1>${escapeHTML(collection.name)}</h1><p>${(collection.recipeIds||[]).length} ${(collection.recipeIds||[]).length===1?'receta':'recetas'}</p><div class="collection-page-actions"><label class="collection-cover-upload">Cambiar portada<input type="file" accept="image/*" hidden></label><button type="button" data-page-rename>Renombrar</button><button type="button" data-page-delete>Eliminar</button></div></div>`;
      const grid=document.createElement('div');grid.className='saved-grid collection-page-grid';
      (collection.recipeIds||[]).forEach(recipe=>{const data=catalog.get(recipe);if(data){const card=makeSavedCard(data);if(card){card.dataset.collectionRecipe=recipe;const mark=card.querySelector('.saved-bookmark');if(mark){mark.textContent='×';mark.classList.add('collection-remove');mark.setAttribute('aria-label','Quitar de colección');}grid.append(card);}}});
      const empty=document.createElement('p');empty.className='saved-empty-message';empty.textContent='Esta colección aún no tiene recetas.';empty.hidden=grid.children.length>0;
      collectionPage.append(hero,grid,empty);
      hero.querySelector('input[type=file]').addEventListener('change',e=>{
        const file=e.target.files[0]; if(!file)return;
        if(!file.type.startsWith('image/')){alert('Selecciona un archivo de imagen válido.');e.target.value='';return;}
        if(file.size>2*1024*1024){alert('La imagen debe pesar máximo 2 MB para no saturar el almacenamiento del navegador.');e.target.value='';return;}
        const reader=new FileReader();
        reader.onload=()=>{collection.coverImage=reader.result;persistCollections();hero.querySelector('.collection-page-cover').innerHTML=collectionCover(collection);};
        reader.onerror=()=>alert('No se pudo leer la imagen. Inténtalo nuevamente.');
        reader.readAsDataURL(file);
      });
      hero.querySelector('[data-page-rename]').dataset.collectionRename=collection.id;
      hero.querySelector('[data-page-delete]').dataset.collectionDelete=collection.id;
      grid.addEventListener('click',e=>{
        const remove=e.target.closest('.collection-remove'); if(!remove)return;
        e.preventDefault(); e.stopPropagation();
        const card=remove.closest('.saved-card'); const recipe=card?.dataset.collectionRecipe;
        if(recipe) openCollectionRemoveModal(recipe, collection.id);
      });
    }
  }
  function ensureSaveModal(){
    if(document.querySelector('.save-modal-overlay'))return document.querySelector('.save-modal-overlay');
    const overlay=document.createElement('div');overlay.className='save-modal-overlay';overlay.hidden=true;
    overlay.innerHTML='<section class="save-modal" role="dialog" aria-modal="true" aria-labelledby="save-modal-title"><button type="button" class="save-modal-close" aria-label="Cerrar">×</button><div class="save-modal-content"></div></section>';
    document.body.append(overlay);return overlay;
  }
  let pendingRecipe=null;
  let pendingRemoval=null;
  let pendingCollectionAction=null;
  let pendingGeneralRemoval=null;
  function openSaveModal(id){
    pendingRecipe=id;
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    const inGeneral=savedSet.has(id);
    content.innerHTML=`<span class="save-modal-kicker">NESCAFÉ MOMENTS</span><h2 id="save-modal-title">Organiza tu receta</h2><p>Elige dónde quieres guardar esta receta. Guardados y Colecciones funcionan por separado.</p><div class="save-modal-options"><button type="button" class="save-option ${inGeneral?'is-selected':''}" data-save-general aria-pressed="${inGeneral}"><span class="save-option-icon">♡</span><span><strong>Guardados generales</strong><small>${inGeneral?'Ya está en Guardados · Pulsa para quitarla':'Guardar en tu biblioteca general'}</small></span><span class="save-option-status">${inGeneral?'✓':''}</span></button>${collections.map(c=>{const included=(c.recipeIds||[]).includes(id);return `<button type="button" class="save-option ${included?'is-selected':''}" data-save-collection="${escapeHTML(c.id)}" aria-pressed="${included}"><span class="save-option-icon">▤</span><span><strong>${escapeHTML(c.name)}</strong><small>${included?'Ya está en esta colección · Pulsa para quitarla':`${(c.recipeIds||[]).length} ${(c.recipeIds||[]).length===1?'receta':'recetas'} · Agregar aquí`}</small></span><span class="save-option-status">${included?'✓':''}</span></button>`;}).join('')}<button type="button" class="save-option save-option-create" data-create-collection><span class="save-option-icon">+</span><span><strong>Crear una colección</strong><small>Organiza recetas por ocasión, sabor o momento</small></span><span class="save-option-arrow">→</span></button></div>`;
    overlay.hidden=false;document.body.classList.add('modal-open');overlay.querySelector('.save-modal-close').focus();
  }
  function openCollectionRemoveModal(recipe,collectionId){
    pendingRemoval={recipe,collectionId};
    const data=catalog.get(recipe);
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    content.innerHTML=`<span class="save-modal-kicker">EDITAR COLECCIÓN</span><h2 id="save-modal-title">Quitar receta</h2><p><strong>${escapeHTML(data?.title||'Esta receta')}</strong> se quitará de esta colección. ¿Quieres conservarla también en Guardados?</p><div class="save-modal-options"><button type="button" class="save-option" data-remove-keep><span class="save-option-icon">♡</span><span><strong>Sí, conservar en Guardados</strong><small>Se quitará solo de esta colección. Si no estaba en Guardados, se agregará.</small></span><span class="save-option-arrow">→</span></button><button type="button" class="save-option" data-remove-everywhere><span class="save-option-icon">⌫</span><span><strong>No, quitar también de Guardados</strong><small>Se quitará de esta colección y de Guardados, pero seguirá en las demás colecciones.</small></span><span class="save-option-arrow">→</span></button><button type="button" class="collection-cancel" data-remove-cancel>Cancelar</button></div>`;
    overlay.hidden=false;document.body.classList.add('modal-open');overlay.querySelector('.save-modal-close').focus();
  }
  function openRenameCollectionModal(collectionId){
    const c=collections.find(item=>item.id===collectionId);if(!c)return;
    pendingCollectionAction={type:'rename',id:collectionId};
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    content.innerHTML=`<span class="save-modal-kicker">PERSONALIZA TU ESPACIO</span><h2 id="save-modal-title">Renombrar colección</h2><p>Cambia el nombre para identificar fácilmente tus recetas.</p><form class="collection-create-form" data-rename-collection-form><label for="collection-rename-input">Nombre de la colección</label><input id="collection-rename-input" maxlength="40" value="${escapeHTML(c.name)}" autocomplete="off" required><p class="collection-form-error" role="alert" aria-live="polite" hidden></p><div class="collection-create-actions"><button type="button" class="collection-cancel">Cancelar</button><button type="submit" class="collection-submit">Guardar cambios</button></div></form>`;
    overlay.hidden=false;document.body.classList.add('modal-open');content.querySelector('input').focus();content.querySelector('input').select();
  }
  function openDeleteCollectionModal(collectionId){
    const c=collections.find(item=>item.id===collectionId);if(!c)return;
    pendingCollectionAction={type:'delete',id:collectionId};
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    content.innerHTML=`<span class="save-modal-kicker">NESCAFÉ MOMENTS</span><h2 id="save-modal-title">¿Eliminar colección?</h2><p>Vas a eliminar <strong>${escapeHTML(c.name)}</strong>. Esta acción quitará la colección, pero tus recetas seguirán en Guardados y en cualquier otra colección.</p><div class="collection-create-actions"><button type="button" class="collection-cancel">Cancelar</button><button type="button" class="collection-submit collection-submit-danger" data-confirm-delete-collection>Eliminar colección</button></div>`;
    overlay.hidden=false;document.body.classList.add('modal-open');content.querySelector('.collection-cancel').focus();
  }
  function openGeneralRemoveModal(recipe){
    pendingGeneralRemoval=recipe;const data=catalog.get(recipe);
    const memberships=collections.filter(c=>(c.recipeIds||[]).includes(recipe));
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    content.innerHTML=`<span class="save-modal-kicker">TUS RECETAS</span><h2 id="save-modal-title">Quitar de Guardados</h2><p><strong>${escapeHTML(data?.title||'Esta receta')}</strong> está en Guardados generales${memberships.length?` y en ${memberships.length===1?'una colección':`${memberships.length} colecciones`}`:''}. ¿Qué quieres hacer?</p><div class="save-modal-options"><button type="button" class="save-option" data-general-remove-only><span class="save-option-icon">♡</span><span><strong>Quitar solo de Guardados</strong><small>La receta permanecerá en ${memberships.length?'sus colecciones':'tu catálogo'}.</small></span><span class="save-option-arrow">→</span></button><button type="button" class="save-option" data-general-remove-all><span class="save-option-icon">⌫</span><span><strong>Quitar también de colecciones</strong><small>Se eliminará de Guardados y de todas las colecciones donde esté.</small></span><span class="save-option-arrow">→</span></button><button type="button" class="collection-cancel" data-general-remove-cancel>Cancelar</button></div>`;
    overlay.hidden=false;document.body.classList.add('modal-open');overlay.querySelector('.save-modal-close').focus();
  }
  function escapeHTML(str){return String(str).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function closeSaveModal(){const overlay=document.querySelector('.save-modal-overlay');if(overlay)overlay.hidden=true;document.body.classList.remove('modal-open');pendingRecipe=null;pendingRemoval=null;pendingCollectionAction=null;pendingGeneralRemoval=null;}
  function showCreateCollectionModal(){
    const overlay=ensureSaveModal(),content=overlay.querySelector('.save-modal-content');
    content.innerHTML='<span class="save-modal-kicker">NUEVA COLECCIÓN</span><h2 id="save-modal-title">Crear una colección</h2><p>Elige un nombre para agrupar tus recetas favoritas.</p><form class="collection-create-form"><label for="collection-name-input">Nombre de la colección</label><input id="collection-name-input" maxlength="40" placeholder="Ej. Cafés para la mañana" autocomplete="off" required><p class="collection-form-error" role="alert" aria-live="polite" hidden></p><div class="collection-create-actions"><button type="button" class="collection-cancel">Cancelar</button><button type="submit" class="collection-submit">Crear colección</button></div></form>';
    content.querySelector('input').focus();
  }
  function createCollection(name,addCurrent=true){
    const trimmed=String(name||'').trim();
    const form=document.querySelector('.collection-create-form');
    const input=form?.querySelector('input');
    const error=form?.querySelector('.collection-form-error');
    const showError=message=>{if(error){error.textContent=message;error.hidden=false;}if(input){input.setAttribute('aria-invalid','true');input.focus();}};
    if(!trimmed){showError('Escribe un nombre para tu colección.');return false;}
    if(collections.some(c=>norm(c.name)===norm(trimmed))){showError('Ya existe una colección con ese nombre. Elige otro.');return false;}
    const id=(window.crypto&&typeof window.crypto.randomUUID==='function')?`collection-${window.crypto.randomUUID()}`:`collection-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    const c={id,name:trimmed,recipeIds:[]};
    if(addCurrent&&pendingRecipe)c.recipeIds.push(pendingRecipe);
    if(addCurrent&&pendingRecipe)persistCatalog();
    collections.push(c);
    if(!persistCollections()){collections.pop();showError('No se pudo guardar la colección. Revisa el almacenamiento disponible en tu navegador.');return false;}
    closeSaveModal();renderCollections();updateButtons();return true;
  }
  function updateButtons(){
    document.querySelectorAll('.bookmark-button').forEach(btn=>{const card=btn.closest('.recipe-card');if(!card)return;const id=recipeId(card);const active=savedSet.has(id)||collections.some(c=>(c.recipeIds||[]).includes(id));btn.classList.toggle('is-saved',active);btn.setAttribute('aria-pressed',String(active));btn.setAttribute('aria-label',active?'Administrar receta guardada':'Guardar receta');});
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
  document.addEventListener('submit',e=>{
    const renameForm=e.target.closest('[data-rename-collection-form]');
    if(renameForm){
      e.preventDefault();const c=collections.find(item=>item.id===pendingCollectionAction?.id);const input=renameForm.querySelector('input');const error=renameForm.querySelector('.collection-form-error');const name=input.value.trim();
      if(!name){error.textContent='Escribe un nombre para la colección.';error.hidden=false;input.focus();return;}
      if(collections.some(item=>item.id!==c?.id&&norm(item.name)===norm(name))){error.textContent='Ya existe una colección con ese nombre.';error.hidden=false;input.focus();return;}
      if(c){const old=c.name;c.name=name;if(!persistCollections()){c.name=old;error.textContent='No se pudieron guardar los cambios. Inténtalo de nuevo.';error.hidden=false;return;}}
      closeSaveModal();renderCollections();if(collectionPage)location.reload();return;
    }
    const form=e.target.closest('.collection-create-form');
    if(form){e.preventDefault();createCollection(form.querySelector('input').value,true);}
  });
  document.addEventListener('click',e=>{
    // Resolver primero esta acción: quitar de colección no elimina de Guardados.
    const removeCollectionRecipe=e.target.closest('.collection-remove');
    if(removeCollectionRecipe){
      const card=removeCollectionRecipe.closest('.saved-card');
      const recipe=card?.dataset.collectionRecipe;
      const collectionId=collectionPage?new URLSearchParams(location.search).get('id'):activeCollection;
      if(recipe&&collectionId)openCollectionRemoveModal(recipe,collectionId);
      return;
    }
    const bookmark=e.target.closest('.bookmark-button');if(bookmark){const card=bookmark.closest('.recipe-card');if(!card)return;const id=recipeId(card);const img=card.querySelector('img'),title=card.querySelector('h3');if(img&&title)catalog.set(id,{id,title:title.textContent.trim(),image:img.getAttribute('src'),meta:[...card.querySelectorAll('.card-meta')].map(x=>x.textContent.trim())});persistCatalog();openSaveModal(id);return;}
    const savedMark=e.target.closest('.saved-bookmark');if(savedMark){const card=savedMark.closest('.saved-card');if(card){const id=recipeId(card);openGeneralRemoveModal(id);}return;}
    const cat=e.target.closest('.recipe-category');if(cat){e.preventDefault();}
    const prodCat=e.target.closest('.products-category');if(prodCat){document.querySelectorAll('.products-category').forEach(b=>b.classList.remove('is-active'));prodCat.classList.add('is-active');filterProducts('',norm(prodCat.textContent));}
    const modalClose=e.target.closest('.save-modal-close');if(modalClose){closeSaveModal();return;}
    if(e.target.classList.contains('save-modal-overlay')){closeSaveModal();return;}
    const saveGeneral=e.target.closest('[data-save-general]');if(saveGeneral&&pendingRecipe){if(savedSet.has(pendingRecipe))savedSet.delete(pendingRecipe);else savedSet.add(pendingRecipe);persistCatalog();persist();openSaveModal(pendingRecipe);updateButtons();return;}
    const saveToCollection=e.target.closest('[data-save-collection]');if(saveToCollection&&pendingRecipe){const c=collections.find(x=>x.id===saveToCollection.dataset.saveCollection);if(c){c.recipeIds=c.recipeIds||[];if(c.recipeIds.includes(pendingRecipe))c.recipeIds=c.recipeIds.filter(id=>id!==pendingRecipe);else c.recipeIds.push(pendingRecipe);persistCatalog();persistCollections();}openSaveModal(pendingRecipe);updateButtons();return;}
    if(e.target.closest('[data-general-remove-only]')&&pendingGeneralRemoval){savedSet.delete(pendingGeneralRemoval);persist();closeSaveModal();renderSaved();updateButtons();return;}
    if(e.target.closest('[data-general-remove-all]')&&pendingGeneralRemoval){const id=pendingGeneralRemoval;savedSet.delete(id);collections.forEach(c=>{c.recipeIds=(c.recipeIds||[]).filter(recipe=>recipe!==id);});persist();persistCollections();closeSaveModal();renderSaved();updateButtons();return;}
    if(e.target.closest('[data-general-remove-cancel]')){closeSaveModal();return;}
    if(e.target.closest('[data-confirm-delete-collection]')&&pendingCollectionAction?.type==='delete'){
      const id=pendingCollectionAction.id;collections=collections.filter(c=>c.id!==id);persistCollections();activeCollection=null;closeSaveModal();
      if(collectionPage)location.href='guardados.html';else{renderCollections();if(collectionGrid)collectionGrid.hidden=false;}return;
    }
    const removeKeep=e.target.closest('[data-remove-keep]');
    const removeEverywhere=e.target.closest('[data-remove-everywhere]');
    if((removeKeep||removeEverywhere)&&pendingRemoval){const {recipe,collectionId}=pendingRemoval;const c=collections.find(item=>item.id===collectionId);if(c)c.recipeIds=(c.recipeIds||[]).filter(id=>id!==recipe);if(removeKeep)savedSet.add(recipe);else savedSet.delete(recipe);persistCollections();persist();closeSaveModal();if(collectionPage){location.reload();}else{renderCollections();renderCollectionDetail();updateButtons();}return;}
    if(e.target.closest('[data-remove-cancel]')){closeSaveModal();return;}
    if(e.target.closest('[data-create-empty-collection]')){pendingRecipe=null;showCreateCollectionModal();return;}
    if(e.target.closest('[data-create-collection]')){showCreateCollectionModal();return;}
    if(e.target.closest('.collection-cancel')){if(pendingRecipe)openSaveModal(pendingRecipe);else closeSaveModal();return;}
    const openCollection=e.target.closest('[data-collection-open]');if(openCollection){location.href=`coleccion.html?id=${encodeURIComponent(openCollection.dataset.collectionOpen)}`;return;}
    if(e.target.closest('[data-collection-back]')){activeCollection=null;renderCollections();if(collectionGrid)collectionGrid.hidden=false;return;}
    const menuToggle=e.target.closest('[data-collection-menu-toggle]');
    if(menuToggle){
      const wrap=menuToggle.closest('.collection-card-menu');
      const menu=wrap?.querySelector('.collection-menu');
      const willOpen=!!menu?.hidden;
      document.querySelectorAll('.collection-menu').forEach(item=>{item.hidden=true;item.closest('.collection-card-menu')?.querySelector('.collection-menu-trigger')?.setAttribute('aria-expanded','false');});
      if(menu&&willOpen){menu.hidden=false;menuToggle.setAttribute('aria-expanded','true');}
      return;
    }
    if(!e.target.closest('.collection-card-menu')){
      document.querySelectorAll('.collection-menu').forEach(item=>{item.hidden=true;item.closest('.collection-card-menu')?.querySelector('.collection-menu-trigger')?.setAttribute('aria-expanded','false');});
    }
    const renameCollection=e.target.closest('[data-collection-rename]');if(renameCollection){openRenameCollectionModal(renameCollection.dataset.collectionRename);return;}
    const deleteCollection=e.target.closest('[data-collection-delete]');if(deleteCollection){openDeleteCollectionModal(deleteCollection.dataset.collectionDelete);return;}
    const tab=e.target.closest('.saved-tab');if(tab){document.querySelectorAll('.saved-tab').forEach(t=>{t.classList.toggle('is-active',t===tab);t.setAttribute('aria-selected',String(t===tab));});activeCollection=null;renderSaved();}
    const missionTab=e.target.closest('.mission-tab');if(missionTab){const tabs=[...document.querySelectorAll('.mission-tab')];tabs.forEach(t=>t.classList.toggle('is-selected',t===missionTab));showMissions(missionTab.textContent.trim());}
  });
  document.addEventListener('change',e=>{
    const input=e.target.closest('[data-collection-cover]');
    if(!input)return;
    const file=input.files?.[0];if(!file)return;
    const collection=collections.find(c=>c.id===input.dataset.collectionCover);
    if(!collection){alert('No encontramos esa colección.');input.value='';return;}
    if(!file.type.startsWith('image/')){alert('Selecciona un archivo de imagen válido.');input.value='';return;}
    if(file.size>2*1024*1024){alert('La imagen debe pesar máximo 2 MB.');input.value='';return;}
    const reader=new FileReader();
    reader.onload=()=>{
      const previous=collection.coverImage;collection.coverImage=reader.result;
      if(!persistCollections()){collection.coverImage=previous;alert('No se pudo guardar la portada. El almacenamiento del navegador podría estar lleno.');return;}
      renderCollections();
    };
    reader.onerror=()=>alert('No se pudo leer la imagen. Inténtalo nuevamente.');
    reader.readAsDataURL(file);
    input.value='';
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
