(() => {
  const products = window.NESCAFE_PRODUCTS || [];
  const params = new URLSearchParams(location.search);
  const requested = params.get('id');
  const product = products.find(item => item.id === requested) || products[0];
  if (!product) return;
  const byId = id => document.getElementById(id);
  const mainImage = byId('product-main-image');
  document.title = `${product.title} | NESCAFÉ Moments`;
  byId('product-breadcrumb-title').textContent = product.title;
  byId('product-title').textContent = product.title;
  byId('product-description').textContent = product.description;
  byId('product-features').innerHTML = product.features.map(feature => `<li>${feature}</li>`).join('');
  mainImage.src = product.detailImage || product.image;
  mainImage.alt = product.title;
  byId('product-presentations').innerHTML = product.presentations.map(size => `<span>${size}</span>`).join('');
  byId('product-recipes-link').href = `recetas.html?producto=${encodeURIComponent(product.id)}`;
  byId('product-buy-link').addEventListener('click', event => {
    event.preventDefault();
    alert('La compra de productos estará disponible próximamente.');
  });
  const related = byId('related-products');
  product.related.map(id => products.find(item => item.id === id)).filter(Boolean).forEach(item => {
    const card = document.createElement('a');
    card.className = 'related-product-card';
    card.href = `producto-detalle.html?id=${encodeURIComponent(item.id)}`;
    card.innerHTML = `<span class="related-product-image"><img src="${item.image}" alt="${item.title}"></span><strong>${item.title}</strong><span class="related-product-link">Ver producto →</span>`;
    related.append(card);
  });
})();
