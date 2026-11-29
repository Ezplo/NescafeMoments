(() => {
  const recipes = window.NESCAFE_RECIPES || [];
  const params = new URLSearchParams(location.search);
  const requested = params.get('id');
  const recipe = recipes.find(item => item.id === requested) || recipes[0];
  if (!recipe) return;

  const byId = id => document.getElementById(id);
  document.title = `${recipe.title} | NESCAFÉ Moments`;
  byId('recipe-breadcrumb-title').textContent = recipe.title;
  byId('recipe-title').textContent = recipe.title;
  byId('recipe-image').src = recipe.image;
  byId('recipe-image').alt = recipe.title;
  byId('recipe-rating').textContent = recipe.rating;
  byId('recipe-time').textContent = recipe.time;
  byId('recipe-difficulty').textContent = recipe.difficulty;
  byId('recipe-ingredients').innerHTML = recipe.ingredients.map(item => `<li>${item}</li>`).join('');
  byId('recipe-product-image').src = recipe.productImage;
  byId('recipe-product-image').alt = recipe.product;
  byId('recipe-product-name').textContent = recipe.product;

  const steps = byId('recipe-steps');
  steps.innerHTML = recipe.steps.map((step, index) => `<li><button class="step-check" type="button" aria-label="Marcar paso ${index + 1}" aria-pressed="false">${index + 1}</button><span>${step}</span></li>`).join('');
  const finish = byId('finish-recipe');
  const updateSteps = () => {
    const checks = [...steps.querySelectorAll('.step-check')];
    const done = checks.filter(button => button.getAttribute('aria-pressed') === 'true').length;
    finish.disabled = done !== checks.length;
    finish.textContent = done === checks.length ? '¡Acabé la receta!' : `Completa los pasos (${done}/${checks.length})`;
  };
  steps.addEventListener('click', event => {
    const button = event.target.closest('.step-check');
    if (!button) return;
    const active = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!active));
    button.closest('li').classList.toggle('is-done', !active);
    updateSteps();
  });
  updateSteps();

  const related = byId('related-recipes');
  recipe.related.map(id => recipes.find(item => item.id === id)).filter(Boolean).forEach(item => {
    const card = document.createElement('article');
    card.className = 'related-recipe-card';
    card.innerHTML = `<a href="receta.html?id=${encodeURIComponent(item.id)}"><img src="${item.image}" alt="${item.title}"><h3>${item.title}</h3><p>☆ ${item.rating}</p><p>◷ ${item.time}</p><span>Ver receta →</span></a>`;
    related.append(card);
  });

  const overlay = byId('recipe-success');
  const close = () => { overlay.classList.remove('is-visible'); overlay.setAttribute('aria-hidden', 'true'); document.body.classList.remove('recipe-modal-open'); };
  const open = () => { overlay.classList.add('is-visible'); overlay.setAttribute('aria-hidden', 'false'); document.body.classList.add('recipe-modal-open'); };
  finish.addEventListener('click', () => {
    const completedKey = `nescafe-recipe-completed-${recipe.id}`;
    let xp = Number(localStorage.getItem('nescafe-total-xp') || 6450);
    const reward = Number(recipe.xp || 0);
    const alreadyCompleted = Boolean(localStorage.getItem(completedKey));
    if (!alreadyCompleted) {
      xp += reward;
      localStorage.setItem(completedKey, 'true');
      localStorage.setItem('nescafe-total-xp', String(xp));
    }
    byId('success-recipe-name').textContent = recipe.title;
    byId('success-xp').textContent = `+${reward} XP`;
    const progress = xp % 8000;
    byId('xp-progress').style.width = `${Math.min(100, progress / 8000 * 100)}%`;
    byId('xp-count').textContent = `${progress}/8000 XP`;
    open();
  });
  byId('success-close').addEventListener('click', close);
  byId('success-return').addEventListener('click', close);
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  document.querySelectorAll('.recipe-rating-stars button').forEach(button => {
    button.addEventListener('click', () => {
      const rating = Number(button.dataset.rating);
      document.querySelectorAll('.recipe-rating-stars button').forEach(star => {
        star.textContent = Number(star.dataset.rating) <= rating ? '★' : '☆';
        star.classList.toggle('is-selected', Number(star.dataset.rating) <= rating);
      });
      localStorage.setItem(`nescafe-rating-${recipe.id}`, String(rating));
    });
  });
})();
