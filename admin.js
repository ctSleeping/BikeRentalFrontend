const adminState = {
  bikes: [],
  stations: [],
};

const $ = (id) => document.getElementById(id);

const form = {
  el: $("bike-form"),
  title: $("form-title"),
  id: $("bike-id"),
  model: $("bike-model"),
  type: $("bike-type"),
  price: $("bike-price"),
  station: $("bike-station"),
  maintenanceRow: $("maintenance-row"),
  maintenance: $("bike-maintenance"),
  error: $("form-error"),
  submit: $("form-submit"),
  cancel: $("form-cancel"),
};

function showLogin(message = "") {
  api.logout();
  $("admin-view").hidden = true;
  $("login-view").hidden = false;
  $("login-error").textContent = message;
}

// Admin-oikeuksien tarkistus
async function checkAdmin() {
  if (!getToken()) return showLogin();
  try {
    const user = await api.me();
    if (user.role !== "Admin") {
      return showLogin("Tunnuksella ei ole ylläpitäjän oikeuksia.");
    }
    $("admin-user").textContent = "Kirjautuneena: " + user.firstName + " " + user.lastName;
    $("login-view").hidden = true;
    $("admin-view").hidden = false;
    await loadAdminData();
  } catch (error) {
    showLogin(error.status === 401 ? "" : errorText(error));
  }
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").textContent = "";
  try {
    await api.login($("login-email").value, $("login-password").value);
    $("login-password").value = "";
    await checkAdmin();
  } catch (error) {
    $("login-error").textContent = errorText(error);
  }
});

$("logout").addEventListener("click", () => {
  showLogin();
  toast("Kirjauduit ulos.");
});

async function loadAdminData() {
  const [stations, bikes] = await Promise.all([api.getStations(), api.getAllBikes()]);
  adminState.stations = stations;
  adminState.bikes = bikes;
  form.station.innerHTML =
    `<option value="">Ei asemaa</option>` +
    stations.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  renderTable();
}

async function reloadBikes() {
  adminState.bikes = await api.getAllBikes();
  renderTable();
}

function stationName(id) {
  return adminState.stations.find((s) => s.id === id)?.name ?? "–";
}

function renderTable() {
  const rows = [...adminState.bikes].sort((a, b) => a.id - b.id);
  $("bike-total").textContent = rows.length + " pyörää järjestelmässä";

  $("bike-rows").innerHTML = rows
    .map((bike) => `
      <tr data-id="${bike.id}">
        <td><div class="cell-model">
          <span class="mini-art type-${bike.type.toLowerCase()}">${bikeSvg(bike.type)}</span>
          <span class="model-text">${escapeHtml(bike.model)}<small>${TYPE_LABELS[bike.type]}</small></span>
        </div></td>
        <td class="num">${formatPrice(bike.pricePerHour)}</td>
        <td>${escapeHtml(stationName(bike.stationId))}</td>
        <td><span class="status status-${bike.status.toLowerCase()}">${STATUS_LABELS[bike.status]}</span></td>
        <td class="row-actions"><div>
          <button type="button" class="btn btn-small" data-action="edit">Muokkaa</button>
          <button type="button" class="btn btn-small btn-danger" data-action="delete">Poista</button>
        </div></td>
      </tr>`)
    .join("");
}

$("bike-rows").addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.closest("tr").dataset.id);
  const bike = adminState.bikes.find((b) => b.id === id);

  if (button.dataset.action === "edit") startEdit(bike);
  if (button.dataset.action === "delete") deleteBike(bike);
});

function readForm() {
  return {
    model: form.model.value.trim(),
    type: form.type.value,
    pricePerHour: Number(form.price.value),
    stationId: form.station.value ? Number(form.station.value) : null,
  };
}

function validate(bike) {
  if (!bike.model) return "Anna pyörälle malli.";
  if (!(bike.pricePerHour >= 0.01 && bike.pricePerHour <= 1000)) return "Tuntihinnan pitää olla 0,01–1000 €.";
  return "";
}

function startEdit(bike) {
  form.id.value = bike.id;
  form.model.value = bike.model;
  form.type.value = bike.type;
  form.price.value = bike.pricePerHour;
  form.station.value = bike.stationId ?? "";
  form.maintenance.checked = bike.status === "InMaintenance";
  form.maintenanceRow.hidden = false;
  form.title.textContent = "Muokkaa pyörää";
  form.submit.textContent = "Tallenna muutokset";
  form.cancel.hidden = false;
  form.error.textContent = "";
  form.model.focus();
}

function resetForm() {
  form.el.reset();
  form.id.value = "";
  form.maintenanceRow.hidden = true;
  form.title.textContent = "Lisää pyörä";
  form.submit.textContent = "Lisää pyörä";
  form.cancel.hidden = true;
  form.error.textContent = "";
}

form.cancel.addEventListener("click", resetForm);

form.el.addEventListener("submit", async (e) => {
  e.preventDefault();
  const bike = readForm();
  const problem = validate(bike);
  form.error.textContent = problem;
  if (problem) return;

  form.submit.disabled = true;
  try {
    if (form.id.value) {
      // Muokkaus
      await api.updateBike(form.id.value, { ...bike, inMaintenance: form.maintenance.checked });
      toast("Muutokset tallennettu: " + bike.model);
    } else {
      // Lisäys
      const created = await api.createBike(bike);
      toast("Pyörä lisätty: " + created.model);
    }
    resetForm();
    await reloadBikes();
  } catch (error) {
    handleError(error, (text) => (form.error.textContent = text));
  } finally {
    form.submit.disabled = false;
  }
});

// Poisto
async function deleteBike(bike) {
  if (!confirm("Poistetaanko " + bike.model + "?")) return;
  try {
    await api.deleteBike(bike.id);
    toast("Pyörä poistettu: " + bike.model);
    if (form.id.value === String(bike.id)) resetForm();
    await reloadBikes();
  } catch (error) {
    handleError(error, toast);
  }
}

function handleError(error, show) {
  if (error.status === 401 || error.status === 403) {
    showLogin(errorText(error));
    return;
  }
  show(errorText(error));
}

let toastTimer;
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 3500);
}

checkAdmin();
