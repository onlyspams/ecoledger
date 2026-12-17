// PASTE your Firebase config here. Until then the site runs in demo login mode.
const config={apiKey: "AIzaSyBABZvXy7P1-ZlzqrzkKqg8vTDyIrKi51A", authDomain: "ecoproject-c45ba.firebaseapp.com",   projectId: "ecoproject-c45ba",   appId: "1:213932100874:web:a52ac9f382c07cae5a7ef3"};
let db,cache={},auth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut;
if(config.apiKey&&window.firebase){
 firebase.initializeApp(config);auth=firebase.auth();db=firebase.firestore?firebase.firestore():null;
 onAuthStateChanged=(a,f)=>a.onAuthStateChanged(f);
 signInWithEmailAndPassword=(a,e,p)=>a.signInWithEmailAndPassword(e,p);
 createUserWithEmailAndPassword=(a,e,p)=>a.createUserWithEmailAndPassword(e,p);
 signOut=a=>a.signOut();
}else{
 onAuthStateChanged=(a,f)=>{const e=localStorage.getItem("demoUser");f(e?{uid:e}:null)};
 signInWithEmailAndPassword=createUserWithEmailAndPassword=async(a,e)=>localStorage.setItem("demoUser",e.toLowerCase());
 signOut=async()=>localStorage.removeItem("demoUser");
}

const P=[["pod","Carbon Passbook Pod","🟢","Home hub: CO2, air quality, waste weight"],
["square","Square","📺","Standby power of TVs and routers"],
["tear","Teardrop","🧊","Fridge and washer fault detection"],
["plug","16A Plug-in","🔌","Geysers, ACs and heaters"],
["car","Car OBD-II + Probe","🚗","Tailpipe CO2, CO and NOx"],
["combo","Home + Car Combo","🏡","Track home and car together"]].map(([id,n,i,d])=>({id,n,i,d,p:1499}));
const page=document.body.dataset.page, $=s=>document.querySelector(s), main=$("main");
let user;
const KEYS=["cart","orders","bills"];
const ref=k=>db.collection("users").doc(user.uid).collection("data").doc(k);
const get=(k,d)=>cache[k]??d;
const set=(k,v)=>{cache[k]=v;
 if(db)ref(k).set({v:JSON.stringify(v)}).catch(e=>pop("Could not save: "+e.code));
 else localStorage.setItem(user.uid+k,JSON.stringify(v))};
const load=async()=>{cache={};
 for(const k of KEYS){
  if(db){const s=await ref(k).get();if(s.exists)cache[k]=JSON.parse(s.data().v)}
  else{const x=localStorage.getItem(user.uid+k);if(x)cache[k]=JSON.parse(x)}}};
const pop=t=>{const e=$("#pop");e.textContent=t;e.className="on";setTimeout(()=>e.className="",2800)};
const items=c=>P.filter(p=>c[p.id]);
const total=c=>items(c).reduce((s,p)=>s+p.p*c[p.id],0);
const card=p=>`<div class="card"><div class="ico">${p.i}</div><h3>${p.n}</h3><p>${p.d}</p><div class="row"><b>₹${p.p}</b><button data-add="${p.id}">Add to cart</button></div></div>`;

function nav(){
 $("nav").innerHTML=`<a href="index.html">🍀 EcoLedger</a><a href="shop.html">Shop</a><a href="cart.html">Cart${user?` (${Object.values(get("cart",{})).reduce((a,b)=>a+b,0)})`:""}</a><a href="orders.html">Orders</a><a href="bills.html">Bills & Credits</a>${user?'<a id="out">Logout</a>':'<a href="login.html">Login</a>'}`;
 if(user)$("#out").onclick=()=>signOut(auth).then(()=>{cache={};location="index.html"});
}

const views={
index(){main.innerHTML=`<section class="hero"><div><h1>Track green.<br>Earn green.</h1><p>Smart sensors and a carbon passbook for your home and car.</p><a class="btn" href="shop.html">Shop devices</a></div><div class="orb"><span>🏠</span></div></section>
<h2>How it works</h2><div class="grid">${[["1. Track","Sensors record energy and emissions."],["2. Understand","See units, kg CO2 and rupees together."],["3. Earn","Every unit saved gives 2 credits."]].map(([a,b])=>`<div class="card"><h3>${a}</h3><p>${b}</p></div>`).join("")}</div>`},

shop(){main.innerHTML=`<h1>Shop</h1><input id="q" placeholder="Search devices"><div class="grid" id="list"></div>`;
 const draw=()=>$("#list").innerHTML=P.filter(p=>(p.n+p.d).toLowerCase().includes($("#q").value.toLowerCase())).map(card).join("")||"No device matches. Try another word.";
 $("#q").oninput=draw;draw()},

cart(){const c=get("cart",{});
 if(!items(c).length){main.innerHTML='<h1>Your cart is empty</h1><a class="btn" href="shop.html">Shop devices</a>';return}
 main.innerHTML=`<h1>Cart</h1>${items(c).map(p=>`<div class="card row"><b>${p.i} ${p.n}</b><span><button data-q="${p.id}" data-d="-1">−</button> ${c[p.id]} <button data-q="${p.id}" data-d="1">+</button></span><b>₹${p.p*c[p.id]}</b></div><br>`).join("")}
 <form class="card box"><h2>Checkout: ₹${total(c)}</h2><input name="name" placeholder="Full name" required><input name="phone" placeholder="10-digit phone" pattern="[0-9]{10}" required><input name="addr" placeholder="Address" required><input name="pin" placeholder="PIN code" pattern="[0-9]{6}" required><select name="pay"><option>Cash on delivery</option><option>UPI (demo)</option></select><button>Place order</button></form>`;
 $("form").onsubmit=e=>{e.preventDefault();
  set("orders",[{id:"EL"+Date.now().toString().slice(-8),date:new Date().toLocaleDateString("en-IN"),list:items(c).map(p=>p.n+" × "+c[p.id]),total:total(c),pay:e.target.pay.value},...get("orders",[])]);
  set("cart",{});nav();pop("🎉 Order placed!");main.innerHTML='<h1>Thank you!</h1><a class="btn" href="orders.html">View my orders</a>'}},

orders(){main.innerHTML="<h1>My orders</h1>"+(get("orders",[]).map(o=>`<div class="card"><div class="row"><b>${o.id}</b><span>${o.date}</span></div><p>${o.list.join("<br>")}</p><b>₹${o.total}</b> · ${o.pay} · Confirmed</div><br>`).join("")||'<p>No orders yet.</p><a class="btn" href="shop.html">Shop devices</a>')},

bills(){const M="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");let i=0;
 const d=get("bills",{base:null,u:[]});
 const prev=k=>k?d.u[k-1]:d.base;
 const cr=k=>d.u[k]!=null&&prev(k)!=null?Math.max(0,prev(k)-d.u[k])*2:0;
 const draw=()=>{const all=M.reduce((s,_,k)=>s+cr(k),0);
  main.innerHTML=`<div class="card box"><div class="row"><button id="b" ${i?"":"disabled"}>Back</button><h2>${M[i]}</h2><button id="n" ${i<11?"":"disabled"}>Next</button></div>
  ${i?"":`<label>Last December’s units (starting point)<input id="base" type="number" min="0" value="${d.base??""}"></label>`}
  <label>Units used in ${M[i]}<input id="u" type="number" min="0" value="${d.u[i]??""}"></label>
  <div class="row"><button id="save">Save</button><button id="meter">⚡ Sync smart meter (demo)</button></div>
  <p>Credits for ${M[i]}</p><div class="big">${cr(i)}</div><p>Total credits: <b>${all}</b></p></div>`;
  $("#b").onclick=()=>{i--;draw()};$("#n").onclick=()=>{i++;draw()};
  const save=v=>{const b=$("#base");if(b)d.base=b.value===""?null:Math.max(0,+b.value);
   if(prev(i)==null)return pop(i?"Fill the previous month first":"Enter last December’s units first");
   if(v===""||+v<0)return pop("Enter valid units");
   d.u[i]=+v;set("bills",d);draw();pop(`Saved. +${cr(i)} credits`)};
  $("#save").onclick=()=>save($("#u").value);
  $("#meter").onclick=e=>{e.target.disabled=true;e.target.textContent="Reading meter…";
   setTimeout(()=>{const p=prev(i)??+($("#base")?.value||300);save(Math.round(p*(.8+Math.random()*.15)))},1500)}};
 draw()},

login(){main.innerHTML=`<form class="card box"><h1>Login</h1><input id="e" type="email" placeholder="Email" required><input id="p" type="password" placeholder="Password (6+ characters)" minlength="6" required><button value="in">Login</button> <button value="up">Create account</button></form>`;
 $("form").onsubmit=ev=>{ev.preventDefault();
  (ev.submitter.value==="up"?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,$("#e").value,$("#p").value).then(()=>location="shop.html").catch(x=>pop(x.code.replace("auth/","").replaceAll("-"," ")))}}
};

document.addEventListener("click",e=>{const {add,q,d}=e.target.dataset;if(!add&&!q)return;
 if(!user)return location="login.html";
 const c=get("cart",{}),k=add||q;c[k]=(c[k]||0)+(add?1:+d);if(c[k]<1)delete c[k];set("cart",c);nav();
 add?pop("Added to cart"):views.cart()});

let ready;
onAuthStateChanged(auth,async u=>{user=u;
 if(u){try{await load()}catch(e){pop("Could not load data: "+e.code)}}
 nav();
 if(!u&&["cart","orders","bills"].includes(page))return location="login.html";
 if(!ready){ready=1;views[page]()}});