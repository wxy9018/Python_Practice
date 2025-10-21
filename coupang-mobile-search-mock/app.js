const state = {
  query: '',
  activeFilters: new Set(),
  sort: 'relevance',
  page: 0,
  pageSize: 16,
  loading: false,
  done: false,
};

// Generate mock data
const categories = ['가전', '식품', '패션', '문구', '완구', '생활', '디지털'];
const sampleTitles = [
  '초강력 무선청소기', '프리미엄 생수 2L x 6', '국민 반팔 티셔츠', '유기농 오트밀', '차량용 무선충전 거치대',
  '저자극 클렌저', '게이밍 마우스', '각종 양념 세트', '스테인리스 물병', 'LED 스탠드', '고속충전 케이블',
  '프레시 샐러드 키트', '에어프라이어 종이호일', '발각질 제거기', '여름용 쿨매트', '아이스 아메리카노 캔',
  '마그네틱 충전기', '슬림 카드지갑', '프로틴 바', '천연 주방세제'
];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function makeProduct(id) {
  const price = rand(2000, 300000);
  const discount = Math.random() < 0.35 ? rand(5, 40) : 0;
  const hasRocket = Math.random() < 0.55;
  const wow = Math.random() < 0.4;
  const fresh = Math.random() < 0.25;
  const rating = +(Math.random() * 5).toFixed(1);
  const reviews = rand(10, 20000);
  const title = sampleTitles[rand(0, sampleTitles.length - 1)] + ' ' + rand(100, 9999);
  return {
    id,
    title,
    category: categories[rand(0, categories.length - 1)],
    image: `https://picsum.photos/seed/${id}/400/400`,
    price,
    origPrice: discount ? Math.round(price / (1 - discount / 100)) : null,
    discount,
    rocket: hasRocket,
    wow,
    fresh,
    rating,
    reviews,
  };
}

const DB = Array.from({ length: 500 }, (_, i) => makeProduct(i + 1));

// DOM refs
const productList = document.getElementById('productList');
const skeletonList = document.getElementById('skeletonList');
const listEnd = document.getElementById('listEnd');
const sentinel = document.getElementById('sentinel');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const chipsBar = document.getElementById('chipsBar');
const openSort = document.getElementById('openSort');
const sortSheet = document.getElementById('sortSheet');
const closeSort = document.getElementById('closeSort');
const applySort = document.getElementById('applySort');

// Init skeletons
(function initSkeletons() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 8; i++) {
    const el = document.createElement('div');
    el.className = 'skel-card';
    el.innerHTML = `
      <div class="skel-img"></div>
      <div class="skel-body">
        <div class="skel-line" style="width: 80%"></div>
        <div class="skel-line" style="width: 60%"></div>
        <div class="skel-line" style="width: 40%"></div>
      </div>
    `;
    frag.appendChild(el);
  }
  skeletonList.appendChild(frag);
})();

function currency(n) {
  return n.toLocaleString('ko-KR');
}

function productCard(p) {
  const badges = [];
  if (p.rocket) badges.push('<span class="badge badge--rocket">로켓배송</span>');
  if (p.wow) badges.push('<span class="badge badge--wow">와우회원가</span>');
  if (p.discount) badges.push(`<span class="badge badge--discount">${p.discount}%</span>`);
  if (p.fresh) badges.push('<span class="badge">프레시</span>');

  return `
    <article class="card" aria-label="${p.title}">
      <img class="card__img" loading="lazy" src="${p.image}" alt="${p.title}" />
      <div class="card__body">
        <div class="card__title">${p.title}</div>
        <div class="card__price-row">
          <div class="card__price">${currency(p.price)}원</div>
          ${p.origPrice ? `<div class="card__orig">${currency(p.origPrice)}원</div>` : ''}
        </div>
        <div class="card__meta">⭐ ${p.rating} (${currency(p.reviews)})</div>
        <div class="badges">${badges.join('')}</div>
      </div>
    </article>
  `;
}

function getFilteredSortedData() {
  const q = state.query.trim().toLowerCase();
  let results = DB.filter(p => (q ? p.title.toLowerCase().includes(q) : true));

  if (state.activeFilters.has('rocket')) results = results.filter(p => p.rocket);
  if (state.activeFilters.has('wow')) results = results.filter(p => p.wow);
  if (state.activeFilters.has('discount')) results = results.filter(p => p.discount > 0);
  if (state.activeFilters.has('fresh')) results = results.filter(p => p.fresh);

  switch (state.sort) {
    case 'latest':
      results = results.slice().sort((a, b) => b.id - a.id);
      break;
    case 'low':
      results = results.slice().sort((a, b) => a.price - b.price);
      break;
    case 'high':
      results = results.slice().sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      results = results.slice().sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      break;
    default: // relevance (simple heuristic)
      results = results.slice().sort((a, b) => b.reviews - a.reviews);
  }

  return results;
}

function renderNextPage() {
  if (state.loading || state.done) return;
  state.loading = true;

  skeletonList.classList.remove('hidden');

  // Simulate network latency
  setTimeout(() => {
    const all = getFilteredSortedData();
    const start = state.page * state.pageSize;
    const end = start + state.pageSize;
    const chunk = all.slice(start, end);

    if (state.page === 0) {
      productList.innerHTML = '';
      listEnd.classList.remove('show');
    }

    const html = chunk.map(productCard).join('');
    productList.insertAdjacentHTML('beforeend', html);

    state.page += 1;
    state.loading = false;
    skeletonList.classList.add('hidden');

    if (end >= all.length) {
      state.done = true;
      listEnd.classList.add('show');
    }
  }, 500 + Math.random() * 400);
}

function resetAndRender() {
  state.page = 0;
  state.done = false;
  renderNextPage();
}

// Search interactions
searchInput.addEventListener('input', (e) => {
  state.query = e.target.value;
  clearSearch.style.visibility = state.query ? 'visible' : 'hidden';
  // Debounce
  if (state._t) cancelAnimationFrame(state._t);
  state._t = requestAnimationFrame(() => resetAndRender());
});
clearSearch.addEventListener('click', () => {
  searchInput.value = '';
  searchInput.focus();
  searchInput.dispatchEvent(new Event('input'));
});

// Filter chips
chipsBar.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip || chip.id === 'openSort') return;
  const key = chip.getAttribute('data-filter');
  if (state.activeFilters.has(key)) {
    state.activeFilters.delete(key);
    chip.classList.remove('active');
  } else {
    state.activeFilters.add(key);
    chip.classList.add('active');
  }
  resetAndRender();
});

// Sort sheet
openSort.addEventListener('click', () => {
  sortSheet.classList.add('open');
});
closeSort.addEventListener('click', () => {
  sortSheet.classList.remove('open');
});
applySort.addEventListener('click', () => {
  const selected = document.querySelector('input[name="sort"]:checked');
  state.sort = selected?.value || 'relevance';
  sortSheet.classList.remove('open');
  resetAndRender();
});

// Infinite scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      renderNextPage();
    }
  });
}, { rootMargin: '400px 0px 600px 0px' });

io.observe(sentinel);

// Initial load
resetAndRender();
