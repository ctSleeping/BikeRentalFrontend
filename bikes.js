const TYPE_LABELS = {
  City: "Kaupunkipyörä",
  Mountain: "Maastopyörä",
  Electric: "Sähköpyörä",
  Kids: "Lasten pyörä",
};

const STATUS_LABELS = {
  Available: "Vapaana",
  Rented: "Vuokrattu",
  InMaintenance: "Huollossa",
};

const priceFormat = new Intl.NumberFormat("fi-FI", { style: "currency", currency: "EUR" });

function formatPrice(value) {
  return priceFormat.format(value);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// Pyöräkuvat (SVG)
function bikeSvg(type) {
  const frame = "var(--bike-frame)";
  const tire = "var(--bike-tire)";
  const kids = type === "Kids";
  const tireWidth = type === "Mountain" ? 9 : 6;
  const r = kids ? 22 : 30;
  const rear = kids ? [62, 92] : [50, 85];
  const front = kids ? [138, 92] : [150, 85];

  let frameParts;
  if (kids) {
    frameParts = `
      <path d="M62 92 L96 92 L84 56 Z M84 56 L126 58 L96 92 M126 58 L138 92" />
      <path d="M120 44 L128 58 M112 44 L130 42" />
      <path d="M74 52 L94 52" stroke-width="7" />`;
  } else if (type === "City") {
    frameParts = `
      <path d="M50 85 L95 85 L82 42 M50 85 L84 50 M132 48 Q104 70 95 85 M132 48 L150 85" />
      <path d="M126 32 L133 48 M118 32 L140 29" />
      <path d="M72 38 L94 38" stroke-width="7" />
      <rect x="137" y="34" width="24" height="15" rx="3" fill="none" />`;
  } else {
    frameParts = `
      <path d="M50 85 L95 85 L82 40 M50 85 L85 48 L133 46 L95 85 M133 46 L150 85" />
      <path d="M128 32 L134 47 M120 31 L143 29" />
      <path d="M72 36 L94 36" stroke-width="7" />`;
    if (type === "Mountain") frameParts += `<path d="M137 50 L153 82" stroke-width="3" />`;
    if (type === "Electric") {
      frameParts += `
        <rect x="102" y="58" width="28" height="11" rx="3" fill="var(--bike-accent)" stroke="none"
              transform="rotate(-42 116 63)" />`;
    }
  }

  return `
    <svg viewBox="0 0 200 125" class="bike-svg" aria-hidden="true">
      <g fill="none" stroke="${tire}" stroke-width="${tireWidth}">
        <circle cx="${rear[0]}" cy="${rear[1]}" r="${r}" />
        <circle cx="${front[0]}" cy="${front[1]}" r="${r}" />
      </g>
      <g fill="none" stroke="${frame}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        ${frameParts}
      </g>
      <circle cx="${kids ? 96 : 95}" cy="${kids ? 92 : 85}" r="5" fill="${tire}" />
    </svg>`;
}
