import{auth,db,ref,get,set,update,remove,onValue,login,logout,watchAuth,esc,money,today}from"./firebase.js";

const $=s=>document.querySelector(s);

let uid="";
let hotelId="";
let unsubs=[];

$("#login").onclick=()=>login().catch(e=>alert(e.message));
$("#logout").onclick=()=>logout();

document.querySelectorAll(".tab").forEach(b=>{
  b.onclick=()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(x=>x.classList.remove("active"));
    b.classList.add("active");
    $("#tab-"+b.dataset.tab).classList.add("active");
  };
});

watchAuth(async u=>{
  if(!u){
    $("#loginNotice").hidden=false;
    $("#dashboard").hidden=true;
    return;
  }

  try{
    uid=u.uid;
    $("#ownerEmail").textContent=u.email||"";

    $("#loginNotice").hidden=true;
    $("#dashboard").hidden=false;

    const us=await get(ref(db,"users/"+uid));

    hotelId=
      us.exists()&&us.val().hotelId
      ?us.val().hotelId
      :"hotel_"+uid.slice(0,12);

    await update(ref(db,"users/"+uid),{
      hotelId,
      role:"owner",
      email:u.email
    });

    $("#hotelIdLabel").textContent=hotelId;

    const h=await get(ref(db,"hotels/"+hotelId));

    if(!h.exists()){
      await set(ref(db,"hotels/"+hotelId),{
        ownerId:uid,
        name:"My Hotel",
        category:"Restaurant",
        active:true,
        rating:0,
        openTime:"11:00",
        closeTime:"22:00",
        slotMinutes:30,
        reservationMinutes:60,
        advanceDays:30,
        autoConfirm:false
      });
    }

    await loadProfile();
    listen();

  }catch(e){
    console.error(e);
    alert("Owner dashboard could not load: "+e.message);
  }
});


async function loadProfile(){

  const s=await get(ref(db,`hotels/${hotelId}`));

  if(!s.exists())return;

  const h=s.val();

  if($("#dashTitle"))
    $("#dashTitle").textContent=h.name||"Dashboard";

  if($("#pName"))
    $("#pName").value=h.name||"";

  if($("#pCategory"))
    $("#pCategory").value=h.category||"";

  if($("#pPhone"))
    $("#pPhone").value=h.phone||"";

  if($("#pAddress"))
    $("#pAddress").value=h.address||"";

  if($("#pLat"))
    $("#pLat").value=h.lat??"";

  if($("#pLng"))
    $("#pLng").value=h.lng??"";

  if($("#pOpen"))
    $("#pOpen").value=h.openTime||"11:00";

  if($("#pClose"))
    $("#pClose").value=h.closeTime||"22:00";

  if($("#pImage"))
    $("#pImage").value=h.image||"";

  if($("#pRating"))
    $("#pRating").value=h.rating??0;

  if($("#pDesc"))
    $("#pDesc").value=h.description||"";

  if($("#setSlot"))
    $("#setSlot").value=h.slotMinutes||30;

  if($("#setDuration"))
    $("#setDuration").value=h.reservationMinutes||60;

  if($("#setDays"))
    $("#setDays").value=h.advanceDays??30;

  if($("#setAuto"))
    $("#setAuto").value=String(h.autoConfirm===true);
}


$("#saveProfile").onclick=async()=>{

  try{

    await update(
      ref(db,`hotels/${hotelId}`),
      {
        name:$("#pName").value.trim(),
        category:$("#pCategory").value.trim(),
        phone:$("#pPhone").value.trim(),
        address:$("#pAddress").value.trim(),

        lat:$("#pLat").value
          ?+$("#pLat").value
          :null,

        lng:$("#pLng").value
          ?+$("#pLng").value
          :null,

        openTime:$("#pOpen").value,
        closeTime:$("#pClose").value,

        image:$("#pImage").value.trim(),

        rating:Math.max(
          0,
          Math.min(
            5,
            +$("#pRating").value||0
          )
        ),

        description:$("#pDesc").value.trim()
      }
    );

    await loadProfile();

    alert("Hotel profile saved successfully.");

  }catch(e){

    console.error(e);
    alert("Profile save failed: "+e.message);

  }
};


$("#saveSettings").onclick=async()=>{

  try{

    await update(
      ref(db,`hotels/${hotelId}`),
      {
        slotMinutes:+$("#setSlot").value,
        reservationMinutes:+$("#setDuration").value,
        advanceDays:+$("#setDays").value,
        autoConfirm:$("#setAuto").value==="true"
      }
    );

    alert("Booking settings saved.");

  }catch(e){

    alert("Settings save failed: "+e.message);

  }
};


$("#addMenu").onclick=async()=>{

  const name=$("#mName").value.trim();
  const price=+$("#mPrice").value;

  if(!name||price<0)
    return alert("Enter item name and valid price");

  const id="item_"+Date.now();

  await set(
    ref(db,`menus/${hotelId}/${id}`),
    {
      name,
      category:$("#mCat").value.trim()||"Menu",
      price,
      mrp:+$("#mMrp").value||price,
      gst:+$("#mGst").value||0,
      prepMinutes:+$("#mPrep").value||0,
      type:$("#mType").value,
      available:$("#mAvailable").value==="true",
      image:$("#mImage").value.trim(),
      description:$("#mDesc").value.trim(),
      createdAt:Date.now()
    }
  );

  [
    "#mName",
    "#mCat",
    "#mPrice",
    "#mMrp",
    "#mImage",
    "#mDesc"
  ].forEach(x=>$(x).value="");
};


$("#addTable").onclick=async()=>{

  const number=$("#tNo").value.trim();
  const capacity=+$("#tCap").value;

  if(!number||capacity<1)
    return alert("Enter table number and capacity");

  const id="table_"+Date.now();

  await set(
    ref(db,`tables/${hotelId}/${id}`),
    {
      number,
      capacity,
      area:$("#tArea").value.trim()||"Restaurant",
      status:$("#tStatus").value
    }
  );

  $("#tNo").value="";
};


$("#addStaff").onclick=async()=>{

  const name=$("#sName").value.trim();
  const phone=$("#sPhone").value.trim();
  const role=$("#sRole").value;

  if(!name)
    return alert("Enter staff name");

  await set(
    ref(db,`staff/${hotelId}/staff_${Date.now()}`),
    {
      name,
      phone,
      role,
      active:true,
      createdAt:Date.now()
    }
  );

  $("#sName").value="";
  $("#sPhone").value="";
};


/* ================================
   REALTIME DASHBOARD LISTENERS
================================ */

function listen(){

  unsubs.forEach(f=>{
    if(f)f();
  });

  unsubs=[];


  const watch=(path,ok)=>{

    const u=onValue(
      ref(db,path),

      s=>{
        ok(
          s.exists()
          ?s.val()
          :{}
        );
      },

      e=>{
        console.error(
          "Firebase error:",
          path,
          e
        );
      }
    );

    unsubs.push(u);
  };


  watch(
    `menus/${hotelId}`,
    data=>renderMenu(data)
  );


  watch(
    `tables/${hotelId}`,
    data=>renderTables(data)
  );


  watch(
    `bookings/${hotelId}`,
    data=>{

      renderBookings(data);

      renderTodayBookings(data);

      renderStats(
        data,
        lastOrders
      );

    }
  );


  watch(
    `orders/${hotelId}`,
    data=>{

      renderOrders(data);

      renderLiveOrders(data);

      lastOrders=data;

      renderStats(
        lastBookings,
        data
      );

    }
  );


  watch(
    `staff/${hotelId}`,
    data=>renderStaff(data)
  );


  /* Remove permanent Loading text */

  renderTodayBookings({});
  renderLiveOrders({});
  renderStats({}, {});
}


let lastBookings={};
let lastOrders={};


/* ================================
   TODAY BOOKINGS
================================ */

function renderTodayBookings(data){

  lastBookings=data||{};

  const el=$("#todayBookings");

  if(!el)return;

  const d=today();

  const arr=Object.values(data||{})
    .filter(x=>
      !x.date||
      x.date===d
    )
    .sort(
      (a,b)=>
        (a.time||"")
        .localeCompare(
          b.time||""
        )
    );


  el.innerHTML=

    arr.length

    ?

    arr
      .slice(0,8)
      .map(x=>`

        <article class="booking">

          <div class="row">

            <b>
              ${esc(x.time||"Time not set")}
              • Table
              ${esc(x.tableNumber||"-")}
            </b>

            <span class="pill">
              ${esc(x.status||"requested")}
            </span>

          </div>

          <p>
            ${esc(x.name||"Guest")}
            •
            ${esc(x.phone||"")}
            •
            ${x.guests||0}
            guests
          </p>

        </article>

      `)
      .join("")

    :

    `
      <div class="empty">
        No bookings today.
      </div>
    `;
}


/* ================================
   LIVE ORDERS
================================ */

function renderLiveOrders(data){

  lastOrders=data||{};

  const el=$("#liveOrders");

  if(!el)return;

  const active=[
    "received",
    "preparing",
    "ready",
    "out_for_delivery"
  ];


  const arr=Object.values(data||{})
    .filter(x=>
      active.includes(
        x.status
      )
    )
    .sort(
      (a,b)=>
        (b.createdAt||0)-
        (a.createdAt||0)
    );


  el.innerHTML=

    arr.length

    ?

    arr
      .slice(0,8)
      .map(x=>`

        <article class="booking">

          <div class="row">

            <b>
              ${esc(
                x.orderId||
                "Order"
              )}
            </b>

            <span class="pill">
              ${esc(
                x.status||
                "received"
              )}
            </span>

          </div>

          <p>

            ${esc(
              x.customerName||
              "Customer"
            )}

            •

            ${esc(
              x.orderType||
              "Dine-in"
            )}

            •

            ${money(
              x.total||0
            )}

          </p>

        </article>

      `)
      .join("")

    :

    `
      <div class="empty">
        No live orders right now.
      </div>
    `;
}


/* ================================
   DASHBOARD STATS
================================ */

function renderStats(
  bookings,
  orders
){

  const el=$("#stats");

  if(!el)return;

  const b=Object.values(
    bookings||{}
  );

  const o=Object.values(
    orders||{}
  );

  const d=today();


  const todayB=
    b.filter(
      x=>x.date===d
    ).length;


  const activeO=
    o.filter(
      x=>
        [
          "received",
          "preparing",
          "ready",
          "out_for_delivery"
        ].includes(
          x.status
        )
    ).length;


  const completedO=
    o.filter(
      x=>
        x.status===
        "completed"
    ).length;


  const revenue=
    o
      .filter(
        x=>
          x.status===
          "completed"
      )
      .reduce(
        (sum,x)=>
          sum+
          (Number(x.total)||0),
        0
      );


  el.innerHTML=`

    <div class="stat">

      <small>
        Today's bookings
      </small>

      <strong>
        ${todayB}
      </strong>

    </div>


    <div class="stat">

      <small>
        Live orders
      </small>

      <strong>
        ${activeO}
      </strong>

    </div>


    <div class="stat">

      <small>
        Completed orders
      </small>

      <strong>
        ${completedO}
      </strong>

    </div>


    <div class="stat">

      <small>
        Completed sales
      </small>

      <strong>
        ${money(revenue)}
      </strong>

    </div>

  `;
}


/* ================================
   MENU
================================ */

function renderMenu(data){

  const entries=
    Object.entries(
      data||{}
    );


  $("#menuList").innerHTML=

    entries.length

    ?

    entries
      .map(
        ([id,x])=>`

        <article class="item-card compact">

          <div>

            <span class="pill">
              ${esc(
                x.category||
                "Menu"
              )}
            </span>

            <h3>
              ${esc(
                x.name||
                "Unnamed item"
              )}
            </h3>

            <p>
              ${esc(
                x.description||
                ""
              )}
            </p>

            <b>
              ${money(
                x.price||0
              )}
            </b>

            <small>
              ${
                x.available
                ?"Available"
                :"Out of stock"
              }
            </small>

          </div>


          <div class="actions">

            <button
              data-edit="${id}"
            >
              Toggle
            </button>

            <button
              class="danger"
              data-del="${id}"
            >
              Delete
            </button>

          </div>

        </article>

      `
      )
      .join("")

    :

    `
      <div class="empty">
        No items.
        Add your first menu item above.
      </div>
    `;


  $("#menuList")
    .querySelectorAll(
      "[data-del]"
    )
    .forEach(b=>{

      b.onclick=()=>{

        remove(
          ref(
            db,
            `menus/${hotelId}/${b.dataset.del}`
          )
        );

      };

    });


  $("#menuList")
    .querySelectorAll(
      "[data-edit]"
    )
    .forEach(b=>{

      b.onclick=async()=>{

        const s=
          await get(
            ref(
              db,
              `menus/${hotelId}/${b.dataset.edit}`
            )
          );

        await update(
          ref(
            db,
            `menus/${hotelId}/${b.dataset.edit}`
          ),
          {
            available:
              !(
                s.val().available!==false
              )
          }
        );

      };

    });

}


/* ================================
   TABLES
================================ */

function renderTables(data){

  const entries=
    Object.entries(
      data||{}
    );


  $("#tableList").innerHTML=

    entries.length

    ?

    entries
      .map(
        ([id,x])=>`

        <article class="item-card compact">

          <div>

            <h3>
              🪑 ${esc(
                x.number||
                "Table"
              )}
            </h3>

            <p>
              ${x.capacity||0}
              seats •
              ${esc(
                x.area||
                ""
              )}
            </p>

            <span class="pill">
              ${esc(
                x.status||
                "Available"
              )}
            </span>

          </div>


          <div class="actions">

            <button
              data-toggle="${id}"
            >
              Toggle
            </button>

            <button
              class="danger"
              data-del="${id}"
            >
              Delete
            </button>

          </div>

        </article>

      `
      )
      .join("")

    :

    `
      <div class="empty">
        No tables added.
      </div>
    `;


  $("#tableList")
    .querySelectorAll(
      "[data-del]"
    )
    .forEach(b=>{

      b.onclick=()=>{

        remove(
          ref(
            db,
            `tables/${hotelId}/${b.dataset.del}`
          )
        );

      };

    });


  $("#tableList")
    .querySelectorAll(
      "[data-toggle]"
    )
    .forEach(b=>{

      b.onclick=async()=>{

        const s=
          await get(
            ref(
              db,
              `tables/${hotelId}/${b.dataset.toggle}`
            )
          );

        await update(
          ref(
            db,
            `tables/${hotelId}/${b.dataset.toggle}`
          ),
          {
            status:
              s.val().status===
              "Available"
              ?"Disabled"
              :"Available"
          }
        );

      };

    });

}


/* ================================
   BOOKINGS
================================ */

function renderBookings(data){

  const d=
    $("#bDate").value||
    today();

  const st=
    $("#bStatus").value;


  const arr=
    Object.values(
      data||{}
    )
    .filter(
      x=>
        (!d||
        x.date===d)
        &&
        (!st||
        x.status===st)
    )
    .sort(
      (a,b)=>
        (a.time||"")
        .localeCompare(
          b.time||""
        )
    );


  $("#bookingList").innerHTML=

    arr.length

    ?

    arr
      .map(
        x=>`

        <article class="booking">

          <div class="row">

            <b>
              ${esc(
                x.time||
                ""
              )}
              • Table
              ${esc(
                x.tableNumber||
                ""
              )}
            </b>

            <span class="pill">
              ${esc(
                x.status||
                ""
              )}
            </span>

          </div>


          <p>
            ${esc(
              x.name||
              ""
            )}

            •

            ${esc(
              x.phone||
              ""
            )}

            •

            ${x.guests||0}
            guests
          </p>


          <p>
            ${esc(
              x.special||
              ""
            )}
          </p>


          <select
            data-book="${esc(
              x.bookingId||
              ""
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

    :

    `
      <div class="empty">
        No bookings for this filter.
      </div>
    `;


  $("#bookingList")
    .querySelectorAll(
      "select"
    )
    .forEach(s=>{

      const item=
        data[s.dataset.book];

      if(item)
        s.value=
          item.status||
          "requested";


      s.onchange=()=>{

        update(
          ref(
            db,
            `bookings/${hotelId}/${s.dataset.book}`
          ),
          {
            status:s.value,
            updatedAt:Date.now()
          }
        );

      };

    });

}


$("#bDate").value=today();

$("#bDate").onchange=
  ()=>refreshBookings();

$("#bStatus").onchange=
  ()=>refreshBookings();


async function refreshBookings(){

  const s=
    await get(
      ref(
        db,
        `bookings/${hotelId}`
      )
    );

  renderBookings(
    s.exists()
    ?s.val()
    :{}
  );

}


/* ================================
   ORDERS
================================ */

function renderOrders(data){

  const arr=
    Object.values(
      data||{}
    )
    .sort(
      (a,b)=>
        (b.createdAt||0)-
        (a.createdAt||0)
    );


  $("#orderList").innerHTML=

    arr.length

    ?

    arr
      .map(
        x=>`

        <article class="booking">

          <div class="row">

            <b>
              ${esc(
                x.orderId||
                "Order"
              )}
            </b>

            <span class="pill">
              ${esc(
                x.status||
                ""
              )}
            </span>

          </div>


          <p>

            ${esc(
              x.customerName||
              "Customer"
            )}

            •

            ${esc(
              x.phone||
              ""
            )}

            •

            ${money(
              x.total||0
            )}

            •

            ${esc(
              x.orderType||
              ""
            )}

          </p>


          <p>

            ${
              (x.items||[])
              .map(
                i=>
                  `${esc(i.name)} × ${i.qty}`
              )
              .join(" • ")
            }

          </p>


          <select
            data-order="${esc(
              x.orderId||
              ""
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

    :

    `
      <div class="empty">
        No orders.
      </div>
    `;


  $("#orderList")
    .querySelectorAll(
      "select"
    )
    .forEach(s=>{

      const item=
        data[s.dataset.order];

      if(item)
        s.value=
          item.status||
          "received";


      s.onchange=()=>{

        update(
          ref(
            db,
            `orders/${hotelId}/${s.dataset.order}`
          ),
          {
            status:s.value,
            updatedAt:Date.now()
          }
        );

      };

    });

}


/* ================================
   STAFF
================================ */

function renderStaff(data){

  const entries=
    Object.entries(
      data||{}
    );


  $("#staffList").innerHTML=

    entries.length

    ?

    entries
      .map(
        ([id,x])=>`

        <article class="booking">

          <div class="row">

            <b>
              ${esc(
                x.name||
                "Staff"
              )}
            </b>

            <span class="pill">
              ${esc(
                x.role||
                ""
              )}
            </span>

          </div>

          <p>
            ${esc(
              x.phone||
              ""
            )}
          </p>


          <button
            class="danger"
            data-del-staff="${id}"
          >
            Remove
          </button>

        </article>

      `
      )
      .join("")

    :

    `
      <div class="empty">
        No staff records.
      </div>
    `;


  $("#staffList")
    .querySelectorAll(
      "[data-del-staff]"
    )
    .forEach(b=>{

      b.onclick=()=>{

        remove(
          ref(
            db,
            `staff/${hotelId}/${b.dataset.delStaff}`
          )
        );

      };

    });

}
