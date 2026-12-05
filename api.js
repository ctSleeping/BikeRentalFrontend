const TOKEN_KEY = "bikerental-token";

function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
  }
}

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Virheilmoitukset
const ERROR_MESSAGES = {
  BikeNotFound: "Pyörää ei löytynyt. Se on ehkä jo poistettu.",
  BikeRented: "Pyörä on vuokrattuna, joten sitä ei voi poistaa tai siirtää huoltoon.",
  StationNotFound: "Valittua asemaa ei löytynyt.",
  InvalidCredentials: "Sähköposti tai salasana on väärin.",
  NetworkError: "APIin ei saatu yhteyttä. Tarkista, että backend on käynnissä osoitteessa " + API_BASE + ".",
};

function errorText(error) {
  if (error instanceof ApiError) {
    if (ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code];
    if (error.status === 401) return "Kirjautuminen on vanhentunut. Kirjaudu uudelleen.";
    if (error.status === 403) return "Tähän toimintoon tarvitaan ylläpitäjän oikeudet.";
    return error.message;
  }
  return error.message;
}

// Yhteinen fetch-funktio
async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
  }

  let response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NetworkError", ERROR_MESSAGES.NetworkError);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    let message = data?.detail || data?.title || "Pyyntö epäonnistui (" + response.status + ").";
    if (data?.errors) message = Object.values(data.errors).flat().join(" ");
    throw new ApiError(response.status, data?.code || "", message);
  }

  return data;
}

function toQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== null && value !== undefined) search.set(key, value);
  }
  const text = search.toString();
  return text ? "?" + text : "";
}

const api = {
  getBikesPage(filters = {}, page = 1, pageSize = 100) {
    return request("/api/bikes" + toQuery({ ...filters, page, pageSize }));
  },

  // Hae kaikki sivut
  async getAllBikes(filters = {}) {
    const first = await this.getBikesPage(filters, 1);
    const bikes = [...first.items];
    for (let page = 2; page <= first.totalPages; page++) {
      const next = await this.getBikesPage(filters, page);
      bikes.push(...next.items);
    }
    return bikes;
  },

  getStations() {
    return request("/api/stations");
  },

  async login(email, password) {
    const result = await request("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(result.token);
    return result;
  },

  logout() {
    setToken(null);
  },

  me() {
    return request("/api/users/me", { auth: true });
  },

  createBike(bike) {
    return request("/api/bikes", { method: "POST", body: bike, auth: true });
  },

  updateBike(id, bike) {
    return request("/api/bikes/" + id, { method: "PUT", body: bike, auth: true });
  },

  deleteBike(id) {
    return request("/api/bikes/" + id, { method: "DELETE", auth: true });
  },
};
