import { db, ref, get, set, esc, money, makeId, qs } from "./firebase.js";

const $ = (s) => document.querySelector(s);
const id = qs.get("id");
const app = $("#app");

let hotel = {};
let menu = {};
let tables = {};
let cart = [];

try {
  cart = JSON.parse(localStorage.getItem("hotelhubCart") || "[]");
} catch {
  cart = [];
}

function saveCart() {
  localStorage.setItem("hotelhubCart", JSON.stringify(cart));

  const c = $("#cartCount");
  if (c) {
    c.textContent = cart.reduce((n, x) => n + x.qty, 0);
  }
}

function hotelName() {
  return (
    hotel.name ||
    hotel.hotelName ||
    hotel.title ||
    "Hotel"
  );
}

function hotelAddress() {
  return (
    hotel.address ||
    hotel.location ||
    hotel.hotelAddress ||
    "Address not added"
  );
}

function getLat() {
  return hotel.lat ?? hotel.latitude ?? "";
}

function getLng() {
  return hotel.lng ?? hotel.longitude ?? "";
}

function mapsUrl() {
  const lat = getLat();
  const lng = getLng();

  if (lat !== "" && lng !== "") {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      lat + "," + lng
    )}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    hotelAddress()
  )}`;
}

function showError(title, message) {
  app.innerHTML = `
    <div class="empty wide">
      <h2>${esc(title)}</h2>
      <p>${esc(message)}</p>
      <a class="button" href="index.html">
        ← Back to Hotels
      </a>
    </div>
  `;
}

async function read(path, fallback = {}) {
  try {
    const snapshot = await get(ref(db, path));

    if (snapshot.exists()) {
      return snapshot.val();
    }

    return fallback;
  } catch (error) {
    console.warn("HotelHub read failed:", path, error);
    return fallback;
  }
}

async function loadHotel() {
  if (!id) {
    showError(
      "Hotel ID missing",
      "Please open this hotel from the HotelHub listing."
    );
    return;
  }

  // MAIN HOTEL DATA
  try {
    const snapshot = await get(ref(db, `hotels/${id}`));

    if (!snapshot.exists()) {
      showError(
        "Hotel not found",
        "This hotel may have been removed or is not available."
      );
      return;
    }

    hotel = snapshot.val();
  } catch (error) {
    console.error("Hotel read error:", error);

    showError(
      "Hotel could not be loaded",
      "Please check Firebase Realtime Database read permission."
    );

    return;
  }

  /*
    Important:
    Menu, tables and reviews are OPTIONAL.
    Agar inme permission problem ho,
    hotel page phir bhi open hoga.
  */

  menu = await read(`menus/${id}`, {});
  tables = await read(`tables/${id}`, {});
  const reviews = await read(`reviews/${id}`, {});

  renderHotel(reviews);
}

function renderHotel(reviews) {
  const name = hotelName();
  const address = hotelAddress();

  const lat = getLat();
  const lng = getLng();

  const images = [
    hotel.image,
    hotel.coverImage,
    ...(Array.isArray(hotel.gallery) ? hotel.gallery : [])
  ].filter(Boolean);

  const gallery =
    images.length > 0
      ? images
      : [
          "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85"
        ];

  const categories = [
    ...new Set(
      Object.values(menu || {}).map(
        (item) => item.category || "Menu"
      )
    )
  ];

  app.innerHTML = `
    <div class="breadcrumbs">
      <a href="index.html">Home</a>
      /
      ${esc(name)}
    </div>

    <section class="hotel-pro-head">

      <div class="gallery-main">

        <img
          src="${esc(gallery[0])}"
          alt="${esc(name)}"
        >

        <div class="gallery-thumbs">
          ${gallery
            .slice(0, 5)
            .map(
              (image) => `
                <img
                  src="${esc(image)}"
                  alt="${esc(name)} photo"
                >
              `
            )
            .join("")}
        </div>

      </div>

      <div class="hotel-summary">

        <div class="hotel-topline">

          <span class="status ${
            hotel.active === false ? "closed" : "open"
          }">
            ● ${hotel.active === false ? "Closed" : "Open"}
          </span>

          <span class="rating">
            <b>
              ★ ${Number(hotel.rating || 0).toFixed(1)}
            </b>

            ${
              hotel.reviewCount
                ? `(${hotel.reviewCount} reviews)`
                : ""
            }
          </span>

        </div>

        <span class="pill">
          ${esc(hotel.category || "Hotel")}
        </span>

        <!-- HOTEL NAME -->
        <h1 class="hotel-detail-name">
          ${esc(name)}
        </h1>

        <p class="big-address">
          📍 ${esc(address)}
        </p>

        <p>
          ${esc(
            hotel.description ||
              "Welcome to HotelHub."
          )}
        </p>

        <div class="actions">

          <a
            class="button"
            target="_blank"
            rel="noopener"
            href="${mapsUrl()}"
          >
            📍 Get Directions
          </a>

          ${
            hotel.phone
              ? `
                <a
                  class="button secondary"
                  href="tel:${esc(hotel.phone)}"
                >
                  📞 Call Hotel
                </a>
              `
              : ""
          }

        </div>

        <div class="info-chips">
          <span>📶 Wi-Fi</span>
          <span>❄️ AC</span>
          <span>🍽️ Restaurant</span>
          <span>🪑 Table Booking</span>
        </div>

      </div>

    </section>

    <!-- LOCATION -->

    <section class="location-panel">

      <div>

        <span class="eyebrow dark">
          HOTEL LOCATION
        </span>

        <h2>
          ${esc(name)} location
        </h2>

        <p>
          📍 ${esc(address)}
        </p>

        <small>
          ${
            lat !== "" && lng !== ""
              ? `Coordinates: ${esc(lat)}, ${esc(lng)}`
              : "Owner has not added map coordinates yet."
          }
        </small>

      </div>

      <a
        class="button"
        target="_blank"
        rel="noopener"
        href="${mapsUrl()}"
      >
        🗺️ Open in Google Maps →
      </a>

    </section>

    <!-- MENU + BOOKING -->

    <section class="two-col-pro">

      <div>

        <div class="section-head">

          <div>

            <span class="eyebrow dark">
              MENU
            </span>

            <h2>
              Food & drinks
            </h2>

          </div>

          <select id="cat">

            <option value="">
              All categories
            </option>

            ${categories
              .map(
                (category) => `
                  <option value="${esc(category)}">
                    ${esc(category)}
                  </option>
                `
              )
              .join("")}

          </select>

        </div>

        <div
          id="menuGrid"
          class="item-grid-pro"
        ></div>

      </div>

      <aside class="booking-widget-pro">

        <span class="eyebrow dark">
          TABLE RESERVATION
        </span>

        <h2>
          Book a table
        </h2>

        <p class="muted">
          Choose your date, time and guests.
        </p>

        <label>
          Guests

          <input
            id="g"
            type="number"
            min="1"
            max="30"
            value="2"
          >

        </label>

        <label>
          Date

          <input
            id="d"
            type="date"
          >

        </label>

        <label>
          Time

          <input
            id="tm"
            type="time"
            value="${esc(
              hotel.openTime || "19:00"
            )}"
          >

        </label>

        <button
          id="check"
          class="button full"
        >
          Check Availability
        </button>

        <div id="available"></div>

      </aside>

    </section>

    <!-- REVIEWS -->

    <section class="reviews">

      <div class="section-head">

        <div>

          <span class="eyebrow dark">
            CUSTOMER REVIEWS
          </span>

          <h2>
            What guests say
          </h2>

        </div>

        <div class="review-score">
          ★ ${Number(
            hotel.rating || 0
          ).toFixed(1)}
        </div>

      </div>

      <div
        id="reviewList"
        class="review-grid"
      ></div>

      <div class="review-form panel">

        <h3>
          Leave a review
        </h3>

        <div class="form-grid">

          <label>
            Name

            <input
              id="rName"
              placeholder="Your name"
            >
          </label>

          <label>
            Rating

            <select id="rRating">

              <option value="5">
                ★★★★★ 5
              </option>

              <option value="4">
                ★★★★ 4
              </option>

              <option value="3">
                ★★★ 3
              </option>

              <option value="2">
                ★★ 2
              </option>

              <option value="1">
                ★ 1
              </option>

            </select>

          </label>

          <label class="full">

            Review

            <textarea
              id="rText"
              rows="3"
              placeholder="Share your experience"
            ></textarea>

          </label>

        </div>

        <button id="sendReview">
          Submit Review
        </button>

      </div>

    </section>
  `;

  const date = $("#d");

  if (date) {
    date.value =
      new Date().toISOString().slice(0, 10);
  }

  renderMenu();
  renderReviews(reviews);

  const category = $("#cat");

  if (category) {
    category.onchange = renderMenu;
  }

  const check = $("#check");

  if (check) {
    check.onclick = checkTables;
  }

  const reviewButton = $("#sendReview");

  if (reviewButton) {
    reviewButton.onclick = sendReview;
  }

  saveCart();

  document
    .querySelectorAll(".gallery-thumbs img")
    .forEach((thumb) => {
      thumb.onclick = () => {
        const main =
          document.querySelector(
            ".gallery-main > img"
          );

        if (main) {
          main.src = thumb.src;
        }
      };
    });
}

function renderMenu() {
  const grid = $("#menuGrid");

  if (!grid) return;

  const category = $("#cat");
  const selected = category
    ? category.value
    : "";

  const items = Object.entries(
    menu || {}
  ).filter(
    ([, item]) =>
      item.available !== false &&
      (!selected ||
        item.category === selected)
  );

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty wide">
        No menu items are available right now.
      </div>
    `;

    return;
  }

  grid.innerHTML = items
    .map(
      ([itemId, item]) => `
        <article class="item-card-pro">

          <img
            src="${esc(
              item.image ||
                "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=85"
            )}"
            alt="${esc(item.name || "Food")}"
            loading="lazy"
          >

          <div>

            <span class="pill">
              ${esc(
                item.category || "Menu"
              )}
            </span>

            <h3>
              ${esc(
                item.name ||
                  "Menu item"
              )}
            </h3>

            <p>
              ${esc(
                item.description || ""
              )}
            </p>

            <div class="food-meta">

              <span>
                ${esc(
                  item.type || "Food"
                )}
              </span>

              ${
                item.prepMinutes
                  ? `<span>
                      ⏱ ${item.prepMinutes} min
                    </span>`
                  : ""
              }

            </div>

            <div class="hotel-bottom">

              <strong>
                ${money(item.price)}
              </strong>

              <button
                class="button small"
                data-id="${esc(itemId)}"
              >
                Add to Cart
              </button>

            </div>

          </div>

        </article>
      `
    )
    .join("");

  grid
    .querySelectorAll("[data-id]")
    .forEach((button) => {

      button.onclick = () => {

        const item =
          menu[button.dataset.id];

        const existing =
          cart.find(
            (x) =>
              x.itemId ===
                button.dataset.id &&
              x.hotelId === id
          );

        if (existing) {
          existing.qty++;
        } else {
          cart.push({
            itemId:
              button.dataset.id,
            hotelId: id,
            hotelName:
              hotelName(),
            itemName:
              item.name,
            price:
              +item.price,
            qty: 1
          });
        }

        saveCart();

        button.textContent =
          "Added ✓";

        setTimeout(() => {
          button.textContent =
            "Add to Cart";
        }, 800);
      };

    });
}

function renderReviews(data) {
  const list = $("#reviewList");

  if (!list) return;

  const reviews = Object.values(
    data || {}
  ).sort(
    (a, b) =>
      (b.createdAt || 0) -
      (a.createdAt || 0)
  );

  if (!reviews.length) {
    list.innerHTML = `
      <div class="empty wide">
        No reviews yet.
        Be the first guest to review this hotel.
      </div>
    `;

    return;
  }

  list.innerHTML = reviews
    .slice(0, 6)
    .map(
      (review) => `
        <article class="review-card">

          <div class="row">

            <b>
              ${esc(
                review.name ||
                  "Guest"
              )}
            </b>

            <span class="rating">
              ★ ${Number(
                review.rating || 0
              )}
            </span>

          </div>

          <p>
            ${esc(
              review.text || ""
            )}
          </p>

        </article>
      `
    )
    .join("");
}

async function sendReview() {
  const name =
    $("#rName").value.trim();

  const text =
    $("#rText").value.trim();

  if (!name || !text) {
    alert(
      "Enter your name and review."
    );
    return;
  }

  try {
    const review = {
      name,
      rating:
        +$("#rRating").value,
      text,
      createdAt: Date.now()
    };

    await set(
      ref(
        db,
        `reviews/${id}/review_${Date.now()}`
      ),
      review
    );

    alert(
      "Review submitted."
    );

    location.reload();

  } catch (error) {

    console.error(error);

    alert(
      "Review could not be submitted. Please check Firebase Rules."
    );
  }
}

async function checkTables() {

  const guests =
    +$("#g").value;

  const date =
    $("#d").value;

  const time =
    $("#tm").value;

  const result =
    $("#available");

  if (!date || !time) {
    alert(
      "Select date and time."
    );
    return;
  }

  try {

    const bookings =
      await read(
        `bookings/${id}`,
        {}
      );

    const busy =
      new Set();

    Object.values(
      bookings || {}
    ).forEach((booking) => {

      if (
        booking.date === date &&
        ![
          "cancelled",
          "no_show",
          "completed"
        ].includes(
          booking.status
        )
      ) {

        busy.add(
          booking.tableId
        );
      }

    });

    const available =
      Object.entries(
        tables || {}
      ).filter(
        ([tableId, table]) =>
          table.status ===
            "Available" &&
          +table.capacity >=
            guests &&
          !busy.has(tableId)
      );

    if (!available.length) {

      result.innerHTML = `
        <div class="empty">
          No suitable table is available.
        </div>
      `;

      return;
    }

    result.innerHTML = `
      <div class="available-list">

        ${available
          .map(
            ([tableId, table]) => `
              <button
                class="table-choice"
                data-table="${esc(
                  tableId
                )}"
              >
                🪑
                <b>
                  ${esc(
                    table.number ||
                      tableId
                  )}
                </b>

                <small>
                  ${table.capacity}
                  seats
                  •
                  ${esc(
                    table.area ||
                      ""
                  )}
                </small>

              </button>
            `
          )
          .join("")}

      </div>
    `;

    result
      .querySelectorAll(
        "[data-table]"
      )
      .forEach((button) => {

        button.onclick = () =>
          bookTable(
            button.dataset.table,
            guests,
            date,
            time
          );

      });

  } catch (error) {

    console.error(error);

    result.innerHTML = `
      <div class="empty">
        Table availability is temporarily unavailable.
      </div>
    `;
  }
}

async function bookTable(
  tableId,
  guests,
  date,
  time
) {

  const name =
    prompt("Customer name:");

  if (!name) return;

  const phone =
    prompt("Mobile number:");

  if (!phone) return;

  const table =
    tables[tableId];

  const booking = {
    bookingId:
      makeId(),

    hotelId: id,

    hotelName:
      hotelName(),

    tableId,

    tableNumber:
      table.number,

    guests,

    date,

    time,

    durationMinutes:
      +hotel.reservationMinutes ||
      60,

    name:
      name.trim(),

    phone:
      phone.trim(),

    status:
      hotel.autoConfirm === true
        ? "confirmed"
        : "requested",

    createdAt:
      Date.now()
  };

  try {

    await set(
      ref(
        db,
        `bookings/${id}/${booking.bookingId}`
      ),
      booking
    );

    localStorage.setItem(
      "hotelhubLastBooking",
      booking.bookingId
    );

    alert(
      `Booking ${booking.status}\nBooking ID: ${booking.bookingId}`
    );

    location.href =
      `booking.html?id=${encodeURIComponent(
        booking.bookingId
      )}&hotel=${encodeURIComponent(id)}`;

  } catch (error) {

    console.error(error);

    alert(
      "Booking could not be created. Please check Firebase Rules."
    );
  }
}

loadHotel().catch((error) => {

  console.error(error);

  showError(
    "Hotel could not be loaded",
    "Please refresh the page and try again."
  );

});
