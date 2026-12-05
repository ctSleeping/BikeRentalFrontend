const PAGE_SIZE = 6;

const state = {
  bikes: [],
  stations: [],
  page: 1,
};

const els = {
  search: document.getElementById("filter-search"),
  type: document.getElementById("filter-type"),
  status: document.getElementById("filter-status"),
  station: document.getElementById("filter-station"),
  sort: document.getElementById("filter-sort"),
  grid: document.getElementById("bike-grid"),
  count: document.getElementById("result-count"),
  pager: document.getElementById("pager"),
};

function stationName(id) {
  return state.stations.find((s) => s.id === id)?.name ?? "Ei asemaa";
}

// Hae pyörät APIsta
async function loadBikes() {
  els.grid.innerHTML = `<p class="notice">Haetaan pyöriä…</p>`;
  try {
    state.bikes = await api.getAllBikes({
      type: els.type.value,
      status: els.status.value,
      stationId: els.station.value,
    });
    state.page = 1;
    render();
  } catch (error) {
    els.grid.innerHTML = `<div class="notice notice-error"><p>${escapeHtml(errorText(error))}</p></div>`;
    els.count.textContent = "";
  }
}

// Hae asemat
async function loadStations() {
  try {
    state.stations = await api.getStations();
    els.station.innerHTML =
      `<option value="">Kaikki asemat</option>` +
      state.stations.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  } catch {
  }
}

// Haku ja järjestys
function visibleBikes() {
  const term = els.search.value.trim().toLowerCase();
  const list = state.bikes.filter((bike) => bike.model.toLowerCase().includes(term));

  const sort = els.sort.value;
  if (sort === "price-asc") list.sort((a, b) => a.pricePerHour - b.pricePerHour);
  if (sort === "price-desc") list.sort((a, b) => b.pricePerHour - a.pricePerHour);
  if (sort === "name") list.sort((a, b) => a.model.localeCompare(b.model, "fi"));
  return list;
}

function render() {
  const list = visibleBikes();
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages);
  const start = (state.page - 1) * PAGE_SIZE;

  els.count.textContent = list.length === 1 ? "1 pyörä" : list.length + " pyörää";

  els.grid.innerHTML = list.length
    ? list.slice(start, start + PAGE_SIZE).map(bikeCard).join("")
    : `<p class="notice">Yksikään pyörä ei vastaa valintoja. Kokeile muuttaa suodattimia.</p>`;

  renderPager(pages);
}

function bikeCard(bike) {
  return `
    <article class="bike-card type-${bike.type.toLowerCase()}">
      <div class="bike-art">${bikeSvg(bike.type)}</div>
      <div class="bike-info">
        <h3>${escapeHtml(bike.model)}</h3>
        <p class="bike-meta">${TYPE_LABELS[bike.type]}, ${escapeHtml(stationName(bike.stationId))}</p>
        <div class="bike-bottom">
          <p class="price"><strong>${formatPrice(bike.pricePerHour)}</strong> / tunti</p>
          <span class="status status-${bike.status.toLowerCase()}">${STATUS_LABELS[bike.status]}</span>
        </div>
      </div>
    </article>`;
}

function renderPager(pages) {
  if (pages <= 1) {
    els.pager.innerHTML = "";
    return;
  }
  let html = `<button type="button" class="btn" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Edellinen</button>`;
  for (let p = 1; p <= pages; p++) {
    html += `<button type="button" class="page-num" data-page="${p}" ${p === state.page ? 'aria-current="page"' : ""}>${p}</button>`;
  }
  html += `<button type="button" class="btn" data-page="${state.page + 1}" ${state.page === pages ? "disabled" : ""}>Seuraava</button>`;
  els.pager.innerHTML = html;
}

els.type.addEventListener("change", loadBikes);
els.status.addEventListener("change", loadBikes);
els.station.addEventListener("change", loadBikes);

els.search.addEventListener("input", () => {
  state.page = 1;
  render();
});
els.sort.addEventListener("change", render);

els.pager.addEventListener("click", (e) => {
  const button = e.target.closest("[data-page]");
  if (!button || button.disabled) return;
  state.page = Number(button.dataset.page);
  render();
  els.grid.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.getElementById("filters").addEventListener("submit", (e) => e.preventDefault());

loadStations().then(loadBikes);
