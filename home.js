import { db, ref, onValue, esc } from "./firebase.js";

const grid = document.getElementById("hotelGrid");
const search = document.getElementById("search");
const sort = document.getElementById("sort");
const locateBtn = document.getElementById("locate");

let hotels = [];
let userLocation = null;

/* =========================
   NUMBER HELPER
========================= */
function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/* =========================
   DISTANCE CALCULATOR
========================= */
function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;

  const p1 = lat1 * Math.PI / 180;
  const p2 = lat2 * Math.PI / 180;

  const dp = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dp / 2) ** 2 +
    Math.cos(p1) *
      Math.cos(p2) *
      Math.sin(dl / 2) ** 2;

  return R * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

/* =========================
   OPEN / CLOSED
========================= */
function isOpen(hotel) {
  const open = String(hotel.openTime || "00:00");
  const close = String(hotel.closeTime || "23:59");

  const now = new Date();
  const current =
    now.getHours() * 60 +
    now.getMinutes();

  const openParts = open.split(":").map(Number);
  const closeParts = close.split(":").map(Number);

  if (
    openParts.length < 2 ||
    closeParts.length < 2 ||
    !openParts.every(Number.isFinite) ||
    !closeParts.every(Number.isFinite)
  ) {
    return true;
  }

  const start =
    openParts[0] * 60 +
    openParts[1];

  const end =
    closeParts[0] * 60 +
    closeParts[1];

  // Normal opening time
  if (start <= end) {
    return current >= start && current <= end;
  }

  // Overnight opening time
  return current >= start || current <= end;
}

/* =========================
   NORMALIZE HOTEL DATA
========================= */
function normalizeHotel(id, data) {
  const h = data || {};

  const lat = toNumber(
    h.latitude ?? h.lat
  );

  const lng = toNumber(
    h.longitude ??
    h.lng ??
    h.lon
  );

  return {
    id: id,

    ...h,

    name:
      h.name ||
      h.hotelName ||
      "Unnamed Hotel",

    address:
      h.address ||
      h.location ||
      "Location not added",

    category:
      h.category ||
      "Hotel & Restaurant",

    phone:
      h.phone || "",

    rating:
      Number(h.rating ?? 0) || 0,

    image:
      h.image ||
      h.logo ||
      h.coverUrl ||
      "",

    lat: lat,
    lng: lng,

    distance:
      userLocation &&
      lat !== null &&
      lng !== null
        ? distanceKm(
            userLocation.lat,
            userLocation.lng,
            lat,
            lng
          )
        : null
  };
}

/* =========================
   RENDER HOTEL LIST
========================= */
function render() {

  const query =
    String(search?.value || "")
      .trim()
      .toLowerCase();

  let list = hotels.filter(hotel => {

    // Only active hotels
    if (hotel.active === false) {
      return false;
    }

    if (!query) {
      return true;
    }

    return [
      hotel.name,
      hotel.address,
      hotel.category,
      hotel.description
    ].some(value =>
      String(value || "")
        .toLowerCase()
        .includes(query)
    );
  });

  /* SORT */
  const mode = sort?.value || "name";

  if (mode === "rating") {

    list.sort(
      (a, b) =>
        b.rating - a.rating ||
        a.name.localeCompare(b.name)
    );

  } else if (mode === "near") {

    list.sort((a, b) => {

      if (
        a.distance === null &&
        b.distance === null
      ) {
        return a.name.localeCompare(b.name);
      }

      if (a.distance === null) {
        return 1;
      }

      if (b.distance === null) {
        return -1;
      }

      return a.distance - b.distance;
    });

  } else {

    list.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  /* NO HOTEL */
  if (!list.length) {

    grid.innerHTML = `
      <div class="empty">

        <h3>No hotels found</h3>

        <p>
          Try another hotel name,
          location or category.
        </p>

      </div>
    `;

    return;
  }

  /* HOTEL CARDS */

  grid.innerHTML = list.map(hotel => {

    let imageHTML = "";

    if (hotel.image) {

      imageHTML = `
        <img
          src="${esc(hotel.image)}"
          alt="${esc(hotel.name)}"
          loading="lazy"
          onerror="
            this.style.display='none';
            this.nextElementSibling.style.display='grid';
          "
        >
      `;

    }

    const fallback = `
      <div
        class="hotel-image-fallback"
        ${
          hotel.image
            ? 'style="display:none"'
            : ""
        }
      >
        🏨
      </div>
    `;

    const rating =
      hotel.rating > 0
        ? `⭐ ${hotel.rating.toFixed(1)}`
        : "New";

    const distance =
      hotel.distance !== null
        ? `📍 ${hotel.distance.toFixed(1)} km`
        : "";

    const open =
      isOpen(hotel);

    const status =
      open
        ? "Open now"
        : "Closed";

    const statusClass =
      open
        ? "open"
        : "closed";

    let directions = "";

    if (
      hotel.lat !== null &&
      hotel.lng !== null
    ) {

      directions = `
        <a
          class="btn secondary"
          target="_blank"
          rel="noopener"
          href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            hotel.lat + "," + hotel.lng
          )}"
        >
          Directions
        </a>
      `;
    }

    return `
      <article class="hotel-card">

        <div class="hotel-media">

          ${imageHTML}

          ${fallback}

          <span
            class="hotel-status ${statusClass}"
          >
            ${status}
          </span>

        </div>

        <div class="hotel-card-body">

          <div class="hotel-title-row">

            <h3>
              ${esc(hotel.name)}
            </h3>

            <span>
              ${rating}
            </span>

          </div>

          <p class="muted">
            ${esc(hotel.category)}
          </p>

          <p class="hotel-address">
            📍 ${esc(hotel.address)}
          </p>

          ${
            distance
              ? `
                <p class="hotel-distance">
                  ${distance}
                </p>
              `
              : ""
          }

          <div class="hotel-actions">

            <a
              class="btn primary"
              href="hotel.html?id=${encodeURIComponent(
                hotel.id
              )}"
            >
              View Hotel
            </a>

            ${directions}

          </div>

        </div>

      </article>
    `;

  }).join("");
}

/* =========================
   FIREBASE HOTEL DATA
========================= */

function loadHotels() {

  grid.innerHTML = `
    <div class="loading">
      Loading hotels…
    </div>
  `;

  const hotelsRef =
    ref(db, "hotels");

  onValue(
    hotelsRef,

    snapshot => {

      console.log(
        "Firebase hotels:",
        snapshot.val()
      );

      const data =
        snapshot.val() || {};

      hotels =
        Object.entries(data)
          .map(([id, value]) =>
            normalizeHotel(id, value)
          );

      console.log(
        "Hotels loaded:",
        hotels
      );

      render();
    },

    error => {

      console.error(
        "Firebase hotel read error:",
        error
      );

      grid.innerHTML = `
        <div class="empty">

          <h3>
            Hotels could not be loaded
          </h3>

          <p>
            Firebase connection/read
            permission error.
          </p>

        </div>
      `;
    }
  );
}

/* =========================
   SEARCH
========================= */

if (search) {

  search.addEventListener(
    "input",
    render
  );

}

/* =========================
   SORT
========================= */

if (sort) {

  sort.addEventListener(
    "change",
    render
  );

}

/* =========================
   USER LOCATION
========================= */

if (locateBtn) {

  locateBtn.addEventListener(
    "click",
    () => {

      if (!navigator.geolocation) {

        alert(
          "Your browser does not support location."
        );

        return;
      }

      locateBtn.disabled = true;

      locateBtn.textContent =
        "Getting location…";

      navigator.geolocation.getCurrentPosition(

        position => {

          userLocation = {

            lat:
              position.coords.latitude,

            lng:
              position.coords.longitude
          };

          if (sort) {
            sort.value = "near";
          }

          hotels =
            hotels.map(hotel => {

              if (
                hotel.lat === null ||
                hotel.lng === null
              ) {

                return {
                  ...hotel,
                  distance: null
                };
              }

              return {
                ...hotel,

                distance:
                  distanceKm(
                    userLocation.lat,
                    userLocation.lng,
                    hotel.lat,
                    hotel.lng
                  )
              };

            });

          locateBtn.disabled = false;

          locateBtn.textContent =
            "Location enabled";

          render();
        },

        error => {

          console.warn(
            "Location error:",
            error
          );

          locateBtn.disabled = false;

          locateBtn.textContent =
            "Use my location";

          alert(
            "Location permission nahi mili. " +
            "Aap hotel search manually kar sakte hain."
          );
        },

        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );

    }
  );

}

/* =========================
   START
========================= */

loadHotels();
