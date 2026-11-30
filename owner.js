import {
  db,
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  login,
  logout,
  watchAuth,
  esc,
  money,
  today
} from "./firebase.js";

const $ = (s) => document.querySelector(s);

let uid = "";
let hotelId = "";
let unsubs = [];


// ===============================
// LOGIN
// ===============================

$("#login").onclick = () => {

  login().catch((error) => {
    alert(error.message);
  });

};


$("#logout").onclick = () => logout();


// ===============================
// TABS
// ===============================

document.querySelectorAll(".tab").forEach((button) => {

  button.onclick = () => {

    document
      .querySelectorAll(".tab")
      .forEach((x) =>
        x.classList.remove("active")
      );

    document
      .querySelectorAll(".tab-panel")
      .forEach((x) =>
        x.classList.remove("active")
      );

    button.classList.add("active");

    const panel = document.querySelector(
      "#tab-" + button.dataset.tab
    );

    if (panel) {
      panel.classList.add("active");
    }

  };

});


// ===============================
// AUTH
// ===============================

watchAuth(async (user) => {

  if (!user) {

    $("#loginNotice").hidden = false;
    $("#dashboard").hidden = true;

    return;
  }


  uid = user.uid;

  $("#ownerEmail").textContent =
    user.email || "Owner";


  $("#loginNotice").hidden = true;
  $("#dashboard").hidden = false;


  try {

    const userSnap =
      await get(
        ref(db, "users/" + uid)
      );


    hotelId =
      userSnap.exists() &&
      userSnap.val().hotelId

        ? userSnap.val().hotelId

        : "hotel_" +
          uid.slice(0, 12);


    await update(
      ref(db, "users/" + uid),
      {
        hotelId,
        role: "owner",
        email: user.email || ""
      }
    );


    $("#hotelIdLabel").textContent =
      hotelId;


    const hotelSnap =
      await get(
        ref(db, "hotels/" + hotelId)
      );


    if (!hotelSnap.exists()) {

      await set(
        ref(db, "hotels/" + hotelId),
        {
          ownerId: uid,
          ownerUid: uid,

          name: "My Hotel",

          category:
            "Restaurant",

          active: true,

          rating: 0,

          openTime: "11:00",

          closeTime: "22:00",

          slotMinutes: 30,

          reservationMinutes: 60,

          advanceDays: 30,

          autoConfirm: false,

          createdAt:
            Date.now()
        }
      );

    }


    await loadProfile();

    listen();

  } catch (error) {

    console.error(error);

    alert(
      "Owner dashboard could not load: " +
      error.message
    );

  }

});


// ===============================
// LOAD HOTEL PROFILE
// ===============================

async function loadProfile() {

  const snapshot =
    await get(
      ref(db, `hotels/${hotelId}`)
    );


  if (!snapshot.exists()) {
    return;
  }


  const hotel =
    snapshot.val();


  $("#dashTitle").textContent =
    hotel.name ||
    "Dashboard";


  $("#pName").value =
    hotel.name || "";


  $("#pCategory").value =
    hotel.category || "";


  $("#pPhone").value =
    hotel.phone || "";


  $("#pAddress").value =
    hotel.address || "";


  $("#pLat").value =
    hotel.lat ??
    hotel.latitude ??
    "";


  $("#pLng").value =
    hotel.lng ??
    hotel.longitude ??
    "";


  $("#pOpen").value =
    hotel.openTime ||
    "11:00";


  $("#pClose").value =
    hotel.closeTime ||
    "22:00";


  $("#pImage").value =
    hotel.image || "";


  $("#pRating").value =
    hotel.rating ??
    0;


  $("#pDesc").value =
    hotel.description ||
    "";


  $("#setSlot").value =
    hotel.slotMinutes ||
    30;


  $("#setDuration").value =
    hotel.reservationMinutes ||
    60;


  $("#setDays").value =
    hotel.advanceDays ??
    30;


  $("#setAuto").value =
    String(
      hotel.autoConfirm === true
    );


  if (
    hotel.lat != null &&
    hotel.lng != null
  ) {

    $("#locationStatus").textContent =
      `Saved location: ${Number(
        hotel.lat
      ).toFixed(6)}, ${Number(
        hotel.lng
      ).toFixed(6)}`;

  }

}


// ===============================
// SAVE HOTEL PROFILE
// ===============================

$("#saveProfile").onclick =
  async () => {

    try {

      await update(
        ref(db, `hotels/${hotelId}`),
        {

          name:
            $("#pName")
              .value
              .trim(),

          category:
            $("#pCategory")
              .value
              .trim(),

          phone:
            $("#pPhone")
              .value
              .trim(),

          address:
            $("#pAddress")
              .value
              .trim(),

          lat:
            $("#pLat").value
              ? Number(
                  $("#pLat").value
                )
              : null,

          lng:
            $("#pLng").value
              ? Number(
                  $("#pLng").value
                )
              : null,

          openTime:
            $("#pOpen").value,

          closeTime:
            $("#pClose").value,

          image:
            $("#pImage")
              .value
              .trim(),

          rating:
            Math.max(
              0,
              Math.min(
                5,
                Number(
                  $("#pRating")
                    .value
                ) || 0
              )
            ),

          description:
            $("#pDesc")
              .value
              .trim(),

          updatedAt:
            Date.now()

        }
      );


      await loadProfile();


      alert(
        "Hotel profile saved successfully."
      );

    } catch (error) {

      console.error(error);

      alert(
        "Profile save failed:\n" +
        error.message
      );

    }

  };


// ===============================
// AUTOMATIC LOCATION
// ===============================

function setLocationFields(
  latitude,
  longitude
) {

  $("#pLat").value =
    Number(latitude)
      .toFixed(7);


  $("#pLng").value =
    Number(longitude)
      .toFixed(7);


  $("#locationStatus").textContent =
    `Location ready: ${Number(
      latitude
    ).toFixed(6)}, ${Number(
      longitude
    ).toFixed(6)}. Now click Save Hotel Profile.`;

}


// ===============================
// GET CURRENT LOCATION
// ===============================

$("#useLocation").onclick =
  () => {

    if (!navigator.geolocation) {

      alert(
        "This browser does not support location."
      );

      return;
    }


    $("#locationStatus").textContent =
      "📍 Getting your current location...";


    navigator.geolocation.getCurrentPosition(

      (position) => {

        setLocationFields(
          position.coords.latitude,
          position.coords.longitude
        );

      },

      (error) => {

        console.error(
          "Location error:",
          error
        );


        $("#locationStatus").textContent =
          "Location permission was not granted.";


        alert(
          "Location permission allow karein aur dobara try karein."
        );

      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }

    );

  };


// ===============================
// OPEN GOOGLE MAP
// ===============================

$("#openMapLocation").onclick =
  () => {

    const lat =
      $("#pLat").value;

    const lng =
      $("#pLng").value;


    if (lat && lng) {

      window.open(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          lat + "," + lng
        )}`,
        "_blank"
      );

    } else {

      window.open(
        "https://www.google.com/maps",
        "_blank"
      );

    }

  };


// ===============================
// SETTINGS
// ===============================

$("#saveSettings").onclick =
  async () => {

    await update(
      ref(db, `hotels/${hotelId}`),
      {

        slotMinutes:
          Number(
            $("#setSlot").value
          ),

        reservationMinutes:
          Number(
            $("#setDuration").value
          ),

        advanceDays:
          Number(
            $("#setDays").value
          ),

        autoConfirm:
          $("#setAuto").value ===
          "true"

      }
    );


    alert(
      "Booking settings saved."
    );

  };


// ===============================
// ADD MENU
// ===============================

$("#addMenu").onclick =
  async () => {

    const name =
      $("#mName")
        .value
        .trim();


    const price =
      Number(
        $("#mPrice").value
      );


    if (!name || price < 0) {

      alert(
        "Enter item name and valid price."
      );

      return;
    }


    const itemId =
      "item_" +
      Date.now();


    await set(
      ref(
        db,
        `menus/${hotelId}/${itemId}`
      ),
      {

        name,

        category:
          $("#mCat")
            .value
            .trim() ||
          "Menu",

        price,

        mrp:
          Number(
            $("#mMrp").value
          ) || price,

        gst:
          Number(
            $("#mGst").value
          ) || 0,

        prepMinutes:
          Number(
            $("#mPrep").value
          ) || 0,

        type:
          $("#mType").value,

        available:
          $("#mAvailable")
            .value ===
          "true",

        image:
          $("#mImage")
            .value
            .trim(),

        description:
          $("#mDesc")
            .value
            .trim(),

        createdAt:
          Date.now()

      }
    );


    [
      "#mName",
      "#mCat",
      "#mPrice",
      "#mMrp",
      "#mImage",
      "#mDesc"
    ].forEach(
      (selector) => {
        $(selector).value = "";
      }
    );

  };


// ===============================
// ADD TABLE
// ===============================

$("#addTable").onclick =
  async () => {

    const number =
      $("#tNo")
        .value
        .trim();


    const capacity =
      Number(
        $("#tCap").value
      );


    if (!number || capacity < 1) {

      alert(
        "Enter table number and capacity."
      );

      return;
    }


    const tableId =
      "table_" +
      Date.now();


    await set(
      ref(
        db,
        `tables/${hotelId}/${tableId}`
      ),
      {

        number,

        capacity,

        area:
          $("#tArea")
            .value
            .trim() ||
          "Restaurant",

        status:
          $("#tStatus").value,

        createdAt:
          Date.now()

      }
    );


    $("#tNo").value = "";

  };


// ===============================
// ADD STAFF
// ===============================

$("#addStaff").onclick =
  async () => {

    const name =
      $("#sName")
        .value
        .trim();


    const phone =
      $("#sPhone")
        .value
        .trim();


    const role =
      $("#sRole").value;


    if (!name) {

      alert(
        "Enter staff name."
      );

      return;
    }


    await set(
      ref(
        db,
        `staff/${hotelId}/staff_${Date.now()}`
      ),
      {

        name,

        phone,

        role,

        active: true,

        createdAt:
          Date.now()

      }
    );


    $("#sName").value = "";
    $("#sPhone").value = "";

  };


// ===============================
// REALTIME LISTENERS
// ===============================

function listen() {

  unsubs.forEach(
    (unsubscribe) => {

      if (unsubscribe) {
        unsubscribe();
      }

    }
  );


  unsubs = [];


  unsubs.push(

    onValue(
      ref(db, `menus/${hotelId}`),
      (snapshot) => {

        renderMenu(
          snapshot.exists()
            ? snapshot.val()
            : {}
        );

      }
    )

  );


  unsubs.push(

    onValue(
      ref(db, `tables/${hotelId}`),
      (snapshot) => {

        renderTables(
          snapshot.exists()
            ? snapshot.val()
            : {}
        );

      }
    )

  );


  unsubs.push(

    onValue(
      ref(db, `bookings/${hotelId}`),
      (snapshot) => {

        renderBookings(
          snapshot.exists()
            ? snapshot.val()
            : {}
        );

      }
    )

  );


  unsubs.push(

    onValue(
      ref(db, `orders/${hotelId}`),
      (snapshot) => {

        renderOrders(
          snapshot.exists()
            ? snapshot.val()
            : {}
        );

      }
    )

  );


  unsubs.push(

    onValue(
      ref(db, `staff/${hotelId}`),
      (snapshot) => {

        renderStaff(
          snapshot.exists()
            ? snapshot.val()
            : {}
        );

      }
    )

  );

}


// ===============================
// MENU RENDER
// ===============================

function renderMenu(data) {

  const entries =
    Object.entries(data);


  $("#menuList").innerHTML =
    entries.length

      ? entries
          .map(
            ([itemId, item]) => `

              <article class="item-card compact">

                <div>

                  <span class="pill">
                    ${esc(
                      item.category
                    )}
                  </span>

                  <h3>
                    ${esc(
                      item.name
                    )}
                  </h3>

                  <p>
                    ${esc(
                      item.description ||
                      ""
                    )}
                  </p>

                  <b>
                    ${money(
                      item.price
                    )}
                  </b>

                  <small>
                    ${
                      item.available
                        ? "Available"
                        : "Out of stock"
                    }
                  </small>

                </div>


                <div class="actions">

                  <button
                    data-edit="${itemId}"
                  >
                    Toggle
                  </button>

                  <button
                    class="danger"
                    data-del="${itemId}"
                  >
                    Delete
                  </button>

                </div>

              </article>

            `
          )
          .join("")

      : `
          <div class="empty">
            No menu items yet.
          </div>
        `;


  $("#menuList")
    .querySelectorAll(
      "[data-del]"
    )
    .forEach((button) => {

      button.onclick = () =>
        remove(
          ref(
            db,
            `menus/${hotelId}/${button.dataset.del}`
          )
        );

    });


  $("#menuList")
    .querySelectorAll(
      "[data-edit]"
    )
    .forEach((button) => {

      button.onclick =
        async () => {

          const snapshot =
            await get(
              ref(
                db,
                `menus/${hotelId}/${button.dataset.edit}`
              )
            );


          const item =
            snapshot.val();


          await update(
            ref(
              db,
              `menus/${hotelId}/${button.dataset.edit}`
            ),
            {
              available:
                !(
                  item.available !== false
                )
            }
          );

        };

    });

}


// ===============================
// TABLE RENDER
// ===============================

function renderTables(data) {

  const entries =
    Object.entries(data);


  $("#tableList").innerHTML =
    entries.length

      ? entries
          .map(
            ([tableId, table]) => `

              <article class="item-card compact">

                <div>

                  <h3>
                    🪑
                    ${esc(
                      table.number
                    )}
                  </h3>

                  <p>
                    ${table.capacity}
                    seats
                    •
                    ${esc(
                      table.area ||
                      ""
                    )}
                  </p>

                  <span class="pill">
                    ${esc(
                      table.status
                    )}
                  </span>

                </div>


                <div class="actions">

                  <button
                    data-toggle="${tableId}"
                  >
                    Toggle
                  </button>

                  <button
                    class="danger"
                    data-del="${tableId}"
                  >
                    Delete
                  </button>

                </div>

              </article>

            `
          )
          .join("")

      : `
          <div class="empty">
            No tables added.
          </div>
        `;


  $("#tableList")
    .querySelectorAll(
      "[data-del]"
    )
    .forEach((button) => {

      button.onclick = () =>
        remove(
          ref(
            db,
            `tables/${hotelId}/${button.dataset.del}`
          )
        );

    });


  $("#tableList")
    .querySelectorAll(
      "[data-toggle]"
    )
    .forEach((button) => {

      button.onclick =
        async () => {

          const snapshot =
            await get(
              ref(
                db,
                `tables/${hotelId}/${button.dataset.toggle}`
              )
            );


          const table =
            snapshot.val();


          await update(
            ref(
              db,
              `tables/${hotelId}/${button.dataset.toggle}`
            ),
            {
              status:
                table.status ===
                "Available"

                  ? "Disabled"

                  : "Available"
            }
          );

        };

    });

}


// ===============================
// BOOKINGS
// ===============================

function renderBookings(data) {

  const date =
    $("#bDate").value ||
    today();


  const status =
    $("#bStatus").value;


  const bookings =
    Object.values(data)
      .filter(
        (booking) =>
          (!date ||
            booking.date === date) &&
          (!status ||
            booking.status === status)
      )
      .sort(
        (a, b) =>
          (a.time || "")
            .localeCompare(
              b.time || ""
            )
      );


  $("#bookingList").innerHTML =
    bookings.length

      ? bookings
          .map(
            (booking) => `

              <article class="booking">

                <div class="row">

                  <b>
                    ${esc(
                      booking.time
                    )}

                    • Table
                    ${esc(
                      booking.tableNumber
                    )}
                  </b>

                  <span class="pill">
                    ${esc(
                      booking.status
                    )}
                  </span>

                </div>


                <p>
                  ${esc(
                    booking.name
                  )}

                  •

                  ${esc(
                    booking.phone
                  )}

                  •

                  ${booking.guests}
                  guests
                </p>


                <select
                  data-book="${esc(
                    booking.bookingId
                  )}"
                >

                  <option>
                    requested
                  </option>

                  <option>
                    confirmed
                  </option>

                  <option>
                    arrived
                  </option>

                  <option>
                    seated
                  </option>

                  <option>
                    completed
                  </option>

                  <option>
                    cancelled
                  </option>

                  <option>
                    no_show
                  </option>

                </select>

              </article>

            `
          )
          .join("")

      : `
          <div class="empty">
            No bookings for this filter.
          </div>
        `;


  $("#bookingList")
    .querySelectorAll("select")
    .forEach((select) => {

      const booking =
        data[
          select.dataset.book
        ];


      if (!booking) return;


      select.value =
        booking.status;


      select.onchange =
        () => {

          update(
            ref(
              db,
              `bookings/${hotelId}/${select.dataset.book}`
            ),
            {
              status:
                select.value,

              updatedAt:
                Date.now()
            }
          );

        };

    });

}


$("#bDate").value =
  today();


$("#bDate").onchange =
  () => refreshBookings();


$("#bStatus").onchange =
  () => refreshBookings();


async function refreshBookings() {

  const snapshot =
    await get(
      ref(
        db,
        `bookings/${hotelId}`
      )
    );


  renderBookings(
    snapshot.exists()
      ? snapshot.val()
      : {}
  );

}


// ===============================
// ORDERS
// ===============================

function renderOrders(data) {

  const orders =
    Object.values(data)
      .sort(
        (a, b) =>
          (b.createdAt || 0) -
          (a.createdAt || 0)
      );


  $("#orderList").innerHTML =
    orders.length

      ? orders
          .map(
            (order) => `

              <article class="booking">

                <div class="row">

                  <b>
                    ${esc(
                      order.orderId
                    )}
                  </b>

                  <span class="pill">
                    ${esc(
                      order.status
                    )}
                  </span>

                </div>


                <p>
                  ${esc(
                    order.customerName
                  )}

                  •

                  ${esc(
                    order.phone
                  )}

                  •

                  ${money(
                    order.total
                  )}

                  •

                  ${esc(
                    order.orderType
                  )}
                </p>


                <p>
                  ${
                    (order.items || [])
                      .map(
                        (item) =>
                          `${esc(
                            item.name
                          )} × ${
                            item.qty
                          }`
                      )
                      .join(" • ")
                  }
                </p>


                <select
                  data-order="${esc(
                    order.orderId
                  )}"
                >

                  <option>
                    received
                  </option>

                  <option>
                    preparing
                  </option>

                  <option>
                    ready
                  </option>

                  <option>
                    out_for_delivery
                  </option>

                  <option>
                    completed
                  </option>

                  <option>
                    cancelled
                  </option>

                </select>

              </article>

            `
          )
          .join("")

      : `
          <div class="empty">
            No orders.
          </div>
        `;


  $("#orderList")
    .querySelectorAll("select")
    .forEach((select) => {

      const order =
        data[
          select.dataset.order
        ];


      if (!order) return;


      select.value =
        order.status;


      select.onchange =
        () => {

          update(
            ref(
              db,
              `orders/${hotelId}/${select.dataset.order}`
            ),
            {
              status:
                select.value,

              updatedAt:
                Date.now()
            }
          );

        };

    });

}


// ===============================
// STAFF
// ===============================

function renderStaff(data) {

  const entries =
    Object.entries(data);


  $("#staffList").innerHTML =
    entries.length

      ? entries
          .map(
            ([staffId, staff]) => `

              <article class="booking">

                <div class="row">

                  <b>
                    ${esc(
                      staff.name
                    )}
                  </b>

                  <span class="pill">
                    ${esc(
                      staff.role
                    )}
                  </span>

                </div>


                <p>
                  ${esc(
                    staff.phone ||
                    ""
                  )}
                </p>


                <button
                  class="danger"
                  data-del-staff="${staffId}"
                >
                  Remove
                </button>

              </article>

            `
          )
          .join("")

      : `
          <div class="empty">
            No staff records.
          </div>
        `;


  $("#staffList")
    .querySelectorAll(
      "[data-del-staff]"
    )
    .forEach((button) => {

      button.onclick = () =>
        remove(
          ref(
            db,
            `staff/${hotelId}/${button.dataset.delStaff}`
          )
        );

    });

}
