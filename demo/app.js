const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const grid = document.querySelector('#product-grid');
const title = document.querySelector('#results-title');
const kicker = document.querySelector('#results-kicker');
const count = document.querySelector('#results-count');
const replyBox = document.querySelector('#agent-reply');
const replyText = document.querySelector('#reply-text');
const status = document.querySelector('#voice-status');
const micButton = document.querySelector('#mic-button');
const chatMessages = document.querySelector('#chat-messages');
const filterCategory = document.querySelector('#filter-category');
const filterColor = document.querySelector('#filter-color');
const filterBudget = document.querySelector('#filter-budget');
const filterMinPrice = document.querySelector('#filter-min-price');
const minRange = document.querySelector('#filter-min-range');
const maxRange = document.querySelector('#filter-max-range');
let conversation = {};
let visibleProducts = [];
const productsBySku = new Map();
let bag = JSON.parse(localStorage.getItem('stylespeak-demo-bag') || '{}');
let bagToastTimer;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function imageUrl(product) {
  return `/${encodeURI(product.image_path)}`;
}

function formatPrice(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {style: 'currency', currency}).format(value);
}

function renderProducts(products, activeState = {}) {
  visibleProducts = products;
  products.forEach(product => productsBySku.set(product.sku, product));
  const matchReason = activeState.category || activeState.color
    ? [activeState.color, activeState.category ? activeState.category.toLowerCase() : null,
       activeState.budget != null ? `under ${activeState.currency === 'USD' ? '$' : '€'}${activeState.budget}` : null]
      .filter(Boolean).join(' · ')
    : '';
  grid.innerHTML = products.map(product => `
    <article class="product-card">
      <div class="product-image">
        <img src="${imageUrl(product)}" data-product-sku="${escapeHtml(product.sku)}" alt="${escapeHtml(product.visual_description)}" loading="lazy">
        <button type="button" data-add="${escapeHtml(product.sku)}" aria-label="Add ${escapeHtml(product.name)} to bag">+</button>
      </div>
      <div class="product-info">
        <p class="product-brand">${escapeHtml(product.brand)}</p>
        <p class="product-name">${escapeHtml(product.name)}</p>
        <p class="product-price">${formatPrice(product.price_usd)} <small>approx. · ${formatPrice(product.promotional_price, 'EUR')}</small></p>
        ${matchReason ? `<p class="match-reason">Matches ${escapeHtml(matchReason)}</p>` : ''}
        <p class="product-description">${escapeHtml(product.visual_description)}</p>
      </div>
    </article>`).join('');
  document.querySelector('#empty-state').hidden = products.length > 0;
}

function syncFilters(state = {}) {
  filterCategory.value = state.category || '';
  filterColor.value = state.color || '';
  filterBudget.value = state.currency === 'USD' && state.budget != null ? state.budget : '';
  filterMinPrice.value = state.min_price ?? '';
  document.querySelectorAll('[data-category]').forEach(button => {
    button.classList.toggle('active', button.dataset.category === state.category);
  });
}

function addChatMessage(role, message, products = []) {
  products.forEach(product => productsBySku.set(product.sku, product));
  const row = document.createElement('div');
  row.className = `chat-message ${role}`;
  const previews = products.length ? `<div class="chat-products">${products.slice(0, 3).map(product => `
    <div class="chat-product"><img src="${imageUrl(product)}" data-product-sku="${escapeHtml(product.sku)}" alt=""><span>${escapeHtml(product.name)}<strong>${formatPrice(product.price_usd)}</strong></span><button type="button" data-chat-add="${escapeHtml(product.sku)}">Add to bag</button></div>`).join('')}
    <button type="button" class="chat-view-results">View all results</button></div>` : '';
  row.innerHTML = role === 'assistant'
    ? `<span class="chat-avatar">S</span><div class="chat-bubble">${escapeHtml(message)}${previews}</div>`
    : `<div class="chat-bubble">${escapeHtml(message)}</div>`;
  chatMessages.append(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function search(message, spoken = false, fromChat = false) {
  if (!message.trim()) return;
  addChatMessage('user', message);
  document.querySelector('#chat-send').disabled = true;
  status.textContent = 'Finding your styles...';
  try {
    const response = await fetch('/api/search', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({message, state: conversation})
    });
    if (!response.ok) throw new Error('Search failed');
    const result = await response.json();
    conversation = result.state;
    syncFilters(conversation);
    replyText.textContent = result.reply;
    replyBox.hidden = false;
    renderProducts(result.products, result.state);
    kicker.textContent = result.status === 'results' ? 'SELECTED FOR YOU' : 'LET US REFINE YOUR SEARCH';
    title.textContent = result.status === 'results' ? 'Your edit' : 'Your search';
    count.textContent = result.status === 'results' ? `${result.total} matching styles` : '';
    status.textContent = '';
    addChatMessage('assistant', result.reply, result.products);
    if (spoken) speakReply();
    if (!fromChat) document.querySelector('#results-title').scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (error) {
    status.textContent = 'Search is unavailable. Check that the local demo server is running.';
    addChatMessage('assistant', 'Search is unavailable. Check that the local demo server is running.');
  } finally {
    document.querySelector('#chat-send').disabled = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  search(input.value);
});

document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
  input.value = button.dataset.prompt;
  search(input.value);
}));

document.querySelectorAll('[data-category-prompt]').forEach(button => button.addEventListener('click', () => {
  if (button.classList.contains('active')) {
    showFeatured();
    return;
  }
  input.value = button.dataset.categoryPrompt;
  search(input.value);
}));

document.querySelector('#filter-form').addEventListener('submit', event => {
  event.preventDefault();
  const category = filterCategory.selectedOptions[0].textContent;
  const parts = ['Show me'];
  if (filterColor.value) parts.push(filterColor.value);
  parts.push(filterCategory.value ? category : 'items');
  if (filterMinPrice.value) parts.push(`minimum price $${filterMinPrice.value}`);
  if (filterBudget.value) parts.push(`under $${filterBudget.value}`);
  if (!filterCategory.value && !filterColor.value && !filterBudget.value && !filterMinPrice.value) {
    showFeatured();
    return;
  }
  input.value = parts.join(' ');
  closeFilters();
  search(input.value);
});

function closeFilters() {
  document.querySelector('#filter-form').hidden = true;
  document.querySelector('#filter-toggle').setAttribute('aria-expanded', 'false');
}

document.querySelector('#filter-toggle').addEventListener('click', () => {
  const filterForm = document.querySelector('#filter-form');
  filterForm.hidden = !filterForm.hidden;
  document.querySelector('#filter-toggle').setAttribute('aria-expanded', String(!filterForm.hidden));
});

document.addEventListener('click', event => {
  if (!event.target.closest('.header-search') && !event.target.closest('#filter-toggle')) closeFilters();
});
document.querySelector('#clear-filters').addEventListener('click', () => {
  showFeatured();
  closeFilters();
});

function syncPriceRange(changed) {
  let minimum = Number(minRange.value);
  let maximum = Number(maxRange.value);
  if (minimum > maximum) {
    if (changed === minRange) maximum = minimum;
    else minimum = maximum;
    minRange.value = minimum;
    maxRange.value = maximum;
  }
  filterMinPrice.value = minimum || '';
  filterBudget.value = maximum === Number(maxRange.max) ? '' : maximum;
  document.querySelector('#price-min-label').textContent = formatPrice(minimum);
  document.querySelector('#price-max-label').textContent = formatPrice(maximum);
  const range = Number(maxRange.max) - Number(minRange.min);
  const left = ((minimum - Number(minRange.min)) / range) * 100;
  const right = ((maximum - Number(minRange.min)) / range) * 100;
  const fill = document.querySelector('#price-slider-fill');
  fill.style.left = `${left}%`;
  fill.style.width = `${right - left}%`;
  document.querySelector('#filter-min-range').style.zIndex = changed === minRange ? '3' : '2';
}

minRange.addEventListener('input', () => syncPriceRange(minRange));
maxRange.addEventListener('input', () => syncPriceRange(maxRange));
filterMinPrice.addEventListener('input', () => {
  minRange.value = Math.min(Number(filterMinPrice.value || minRange.min), Number(maxRange.value));
  syncPriceRange(minRange);
});
filterBudget.addEventListener('input', () => {
  maxRange.value = Math.max(Number(filterBudget.value || maxRange.max), Number(minRange.value));
  syncPriceRange(maxRange);
});
syncPriceRange(maxRange);

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Recognition) {
  const recognition = new Recognition();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onstart = () => {
    micButton.classList.add('listening');
    micButton.setAttribute('aria-label', 'Stop voice search');
    status.textContent = 'Listening...';
  };
  recognition.onend = () => {
    micButton.classList.remove('listening');
    micButton.setAttribute('aria-label', 'Start voice search');
    if (status.textContent === 'Listening...') status.textContent = '';
  };
  recognition.onerror = event => {
    status.textContent = event.error === 'not-allowed'
      ? 'Microphone access was denied. You can type your request instead.'
      : 'Voice recognition did not finish. Try again or type your request.';
  };
  recognition.onresult = event => {
    const transcript = event.results[event.results.length - 1][0].transcript.trim();
    input.value = transcript;
    search(transcript, true);
  };
  micButton.addEventListener('click', () => {
    if (micButton.classList.contains('listening')) recognition.stop();
    else {
      window.speechSynthesis?.cancel();
      recognition.start();
    }
  });
} else {
  micButton.disabled = true;
  micButton.title = 'Voice recognition is not available in this browser';
  status.textContent = 'Voice recognition is unavailable in this browser. Text search still works.';
}

function speakReply() {
  if (!window.speechSynthesis) {
    status.textContent = 'Spoken responses are unavailable in this browser.';
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(replyText.textContent);
  utterance.lang = 'en-US';
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}
document.querySelector('#speak-button').addEventListener('click', speakReply);

function saveBag() {
  localStorage.setItem('stylespeak-demo-bag', JSON.stringify(bag));
  document.querySelector('#bag-count').textContent = Object.values(bag).reduce((a, b) => a + b.quantity, 0);
  renderBag();
}

function renderBag() {
  const items = Object.values(bag);
  document.querySelector('#bag-items').innerHTML = items.length ? items.map(item => `
    <div class="bag-item"><img src="${imageUrl(item.product)}" alt=""><div>
      <p><strong>${escapeHtml(item.product.name)}</strong></p>
      <p>${formatPrice(item.product.price_usd)} · Qty ${item.quantity}</p>
      <button data-remove="${escapeHtml(item.product.sku)}">Remove</button>
    </div></div>`).join('') : '<p class="bag-note">Your bag is empty. Add a piece you love.</p>';
  document.querySelector('#bag-subtotal').textContent = items.length
    ? `Estimated subtotal: ${formatPrice(items.reduce((sum, item) => sum + item.product.price_usd * item.quantity, 0))}` : '';
}

function addToBag(product) {
  bag[product.sku] ||= {product, quantity: 0};
  bag[product.sku].quantity++;
  saveBag();
  const toast = document.querySelector('#bag-toast');
  toast.hidden = false;
  clearTimeout(bagToastTimer);
  bagToastTimer = setTimeout(() => {toast.hidden = true;}, 4500);
}

let openProductDetails = null;

function closeProductDetails() {
  const drawer = document.querySelector('#product-drawer');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.inert = true;
  openProductDetails = null;
  document.querySelector('#drawer-backdrop').hidden = true;
}

function showProductDetails(product) {
  toggleBag(false);
  toggleChat(false);
  openProductDetails = product;
  document.querySelector('#product-drawer-image').src = imageUrl(product);
  document.querySelector('#product-drawer-image').alt = product.visual_description || product.name;
  document.querySelector('#product-drawer-brand').textContent = product.brand;
  document.querySelector('#product-drawer-name').textContent = product.name;
  document.querySelector('#product-drawer-price').textContent = formatPrice(product.price_usd);
  document.querySelector('#product-drawer-description').textContent = product.visual_description || 'A considered piece from the StyleSpeak collection.';
  const addButton = document.querySelector('#product-drawer-add');
  addButton.textContent = 'Add to bag';
  addButton.disabled = false;
  const drawer = document.querySelector('#product-drawer');
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  drawer.inert = false;
  document.querySelector('#drawer-backdrop').hidden = false;
  document.querySelector('#close-product').focus();
}

grid.addEventListener('click', event => {
  const image = event.target.closest('[data-product-sku]');
  if (image) {
    const product = productsBySku.get(image.dataset.productSku);
    if (product) showProductDetails(product);
    return;
  }
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const product = visibleProducts.find(item => item.sku === button.dataset.add);
  if (!product) return;
  addToBag(product);
  button.textContent = '✓';
  setTimeout(() => button.textContent = '+', 1100);
});

document.querySelector('#bag-items').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  delete bag[button.dataset.remove];
  saveBag();
});

function toggleBag(open) {
  if (open) toggleChat(false);
  const drawer = document.querySelector('#bag-drawer');
  drawer.classList.toggle('open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  drawer.inert = !open;
  document.querySelector('#drawer-backdrop').hidden = !open;
  document.querySelector('#bag-button').setAttribute('aria-expanded', String(open));
  if (open) document.querySelector('#close-bag').focus();
}
document.querySelector('#bag-button').addEventListener('click', () => toggleBag(true));
document.querySelector('#close-bag').addEventListener('click', () => toggleBag(false));
document.querySelector('#close-product').addEventListener('click', closeProductDetails);
document.querySelector('#drawer-backdrop').addEventListener('click', () => {
  toggleBag(false);
  closeProductDetails();
});
document.querySelector('#product-drawer-add').addEventListener('click', event => {
  if (!openProductDetails) return;
  addToBag(openProductDetails);
  event.currentTarget.textContent = 'Added to bag';
  event.currentTarget.disabled = true;
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  toggleBag(false);
  closeProductDetails();
});
document.querySelector('#toast-open-bag').addEventListener('click', () => {
  document.querySelector('#bag-toast').hidden = true;
  toggleBag(true);
});

function toggleChat(open) {
  if (open) toggleBag(false);
  const sidebar = document.querySelector('#chat-sidebar');
  sidebar.classList.toggle('open', open);
  sidebar.setAttribute('aria-hidden', String(!open));
  sidebar.inert = !open;
  document.querySelector('#chat-backdrop').hidden = !open;
  document.querySelector('#chat-launcher').setAttribute('aria-expanded', String(open));
  if (open) document.querySelector('#chat-input').focus();
}
document.querySelector('#chat-launcher').addEventListener('click', () => toggleChat(true));
document.querySelector('#chat-close').addEventListener('click', () => toggleChat(false));
document.querySelector('#chat-backdrop').addEventListener('click', () => toggleChat(false));
document.querySelector('#chat-form').addEventListener('submit', event => {
  event.preventDefault();
  const chatInput = document.querySelector('#chat-input');
  const message = chatInput.value.trim();
  if (!message) return;
  chatInput.value = '';
  search(message, false, true);
});
document.querySelectorAll('[data-chat-prompt]').forEach(button => button.addEventListener('click', () => {
  search(button.dataset.chatPrompt, false, true);
}));
chatMessages.addEventListener('click', event => {
  const image = event.target.closest('[data-product-sku]');
  if (image) {
    const product = productsBySku.get(image.dataset.productSku);
    if (product) showProductDetails(product);
    return;
  }
  const addButton = event.target.closest('[data-chat-add]');
  if (addButton) {
    const product = productsBySku.get(addButton.dataset.chatAdd);
    if (!product) return;
    addToBag(product);
    addButton.textContent = 'Added';
    addButton.disabled = true;
    return;
  }
  if (!event.target.closest('.chat-view-results')) return;
  toggleChat(false);
  document.querySelector('#results-title').scrollIntoView({behavior: 'smooth', block: 'start'});
});
document.addEventListener('keydown', event => {if (event.key === 'Escape') toggleChat(false);});

const guide = document.querySelector('#guide-dialog');
const guideSeenKey = 'stylespeak-guide-v2-seen';
const guideSteps = [
  {
    title: "See what's here.",
    description: 'Browse eight categories, then use the quick filters to choose a color and maximum price.',
    visual: '<div class="guide-categories-preview"><span>Dresses</span><span>Jeans</span><span>Coats</span><span>More styles</span></div>'
  },
  {
    title: 'Tell us what you want.',
    description: 'Search at the top, tap the microphone, or open Ask stylist to chat. Try “black dress under $100.”',
    visual: '<div class="guide-search-preview"><span>black dress under $100</span><span class="guide-preview-action">Find styles →</span></div>'
  },
  {
    title: 'Explore your matches.',
    description: 'We show matching products with images and prices. Tap the plus button on any piece you like.',
    visual: '<div class="guide-result-preview"><span class="guide-preview-image"></span><span><strong>Black dress</strong><small>Under $100 · matching style</small></span><b>+</b></div>'
  },
  {
    title: 'Your bag is always here.',
    description: 'Open “My bag” at the top of the page to review your picks. After adding an item, you can also choose “View bag” from the message.',
    visual: '<div class="guide-bag-preview"><span>My bag</span><b>1</b><small>Find it at the top right</small></div>'
  }
];
let guideIndex = 0;

function renderGuide() {
  const step = guideSteps[guideIndex];
  document.querySelector('#guide-step').textContent = `STEP 0${guideIndex + 1} OF 0${guideSteps.length}`;
  document.querySelector('#guide-title').textContent = step.title;
  document.querySelector('#guide-description').textContent = step.description;
  document.querySelector('#guide-visual').innerHTML = step.visual;
  document.querySelector('#guide-dots').innerHTML = guideSteps.map((_, index) =>
    `<span class="${index === guideIndex ? 'active' : ''}"></span>`).join('');
  document.querySelector('#guide-back').hidden = guideIndex === 0;
  document.querySelector('#guide-next').innerHTML = guideIndex === guideSteps.length - 1
    ? 'Start shopping <span aria-hidden="true">→</span>'
    : 'Next <span aria-hidden="true">→</span>';
}

function openGuide() {
  toggleBag(false);
  toggleChat(false);
  guideIndex = 0;
  renderGuide();
  if (!guide.open) guide.showModal();
}

function closeGuide(startShopping = false) {
  guide.close();
  if (startShopping) {
    document.querySelector('#discover').scrollIntoView({behavior: 'smooth'});
    input.focus({preventScroll: true});
  }
}

document.querySelector('#guide-link').addEventListener('click', openGuide);
document.querySelector('#guide-close').addEventListener('click', () => closeGuide());
document.querySelector('#guide-skip').addEventListener('click', () => closeGuide());
document.querySelector('#guide-back').addEventListener('click', () => {
  guideIndex = Math.max(0, guideIndex - 1);
  renderGuide();
});
document.querySelector('#guide-next').addEventListener('click', () => {
  if (guideIndex === guideSteps.length - 1) closeGuide(true);
  else {
    guideIndex++;
    renderGuide();
  }
});
guide.addEventListener('close', () => localStorage.setItem(guideSeenKey, '1'));
guide.addEventListener('click', event => {if (event.target === guide) closeGuide();});
if (!localStorage.getItem(guideSeenKey)) openGuide();

let featured;
function showFeatured() {
  conversation = {};
  input.value = '';
  syncFilters();
  replyBox.hidden = true;
  title.textContent = 'Featured finds';
  kicker.textContent = 'THE COLLECTION';
  if (featured) {
    renderProducts(featured.products);
    count.textContent = `Explore ${featured.total} curated styles`;
  }
}

saveBag();
fetch('/api/featured').then(response => response.json()).then(result => {
  featured = result;
  document.querySelectorAll('[data-category]').forEach(button => {
    const total = result.categories[button.dataset.category] || 0;
    button.querySelector('small').textContent = `${total} pieces`;
  });
  filterColor.innerHTML = '<option value="">Any color</option>' + Object.keys(result.colors).sort().map(color =>
    `<option value="${escapeHtml(color)}">${escapeHtml(color[0].toUpperCase() + color.slice(1))} (${result.colors[color]})</option>`).join('');
  showFeatured();
}).catch(() => {status.textContent = 'Could not load the local catalog.';});
