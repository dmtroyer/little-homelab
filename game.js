"use strict";
const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
const stage = $("#stage");
stage.innerHTML = roomArt() + rackArt();
const items = [
  ["switch", "Switch", "12 ports"],
  ["panel", "Patch panel", "12 ports"],
  ["server", "Server", "2 LAN"],
  ["pdu", "PDU", "6 outlets"]
];
$("#items").innerHTML = items.map(([type, name, detail]) =>
  `<button class="card" data-item="${type}">${thumbnail(type)}<span>${name}<small>${detail} · 1U</small></span><b></b></button>`
).join("");
$("#palette").innerHTML = Object.entries(Lab.colors).map(([name, color]) =>
  `<button data-color="${name}" aria-label="${name} Ethernet" title="${name}" style="--color:${color}"><svg><use href="#check"/></svg></button>`
).join("");
for (const btn of $$("[data-cable]")) {
  btn.insertAdjacentHTML("afterbegin", cableThumbnail(btn.dataset.cable === "power", Lab.colors.Teal));
}

const camera = {zoom:1,x:550,y:546};
function resize() {
  const ratio = stage.clientWidth / stage.clientHeight;
  // Reserve clear wall space for the title on phones.
  const margin = stage.clientWidth < 580 ? 60 : 0;
  const width = Math.max(980, 900 * stage.clientWidth / Math.max(1, stage.clientHeight - margin));
  const height = width / ratio;
  const w = width / camera.zoom, h = height / camera.zoom;
  const extent = 1 - 1 / camera.zoom;
  camera.x = clamp(camera.x,550-extent*440,550+extent*470);
  camera.y = clamp(camera.y,546-extent*330,546+extent*330);
  const cy = camera.y - (96 + Math.min(55, (height-900)*.27)) * Math.max(0, 3-2*camera.zoom);
  $(".room").classList.toggle("zoomed", camera.zoom>1);
  stage.setAttribute("viewBox", [camera.x-w/2,cy-h/2,w,h].join(" "));
  // Leave a strip of wall for the outlet beside the right rail.
  const spread = Math.max(14, (width-1100)*.44);
  $("#legs use").setAttribute("x", 32-spread);
  $("#legs use:last-child").setAttribute("transform", `translate(${1068+spread}) scale(-1 1)`);
  $("#zoomReset").textContent = Math.round(camera.zoom*100) + "%";
  $("#zoomOut").disabled = camera.zoom <= 1;
  $("#zoomIn").disabled = camera.zoom >= 2.5;
}
new ResizeObserver(resize).observe(stage);
resize();

const storageKey = "little-homelab.v3";
let rack = Lab.blank();
const prefs = {
  sound: true, motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  tips: true, color: "Teal", side: "front", cable: "ethernet"
};
try {
  let data = JSON.parse(localStorage.getItem(storageKey));
  if (!data) {
    // Upgrade only older saves. A disconnected v3 wall cord stays disconnected.
    const previous = localStorage.getItem("little-homelab.v2") ?? localStorage.getItem("little-homelab.v1");
    data = JSON.parse(previous);
    if (data?.rack) data.rack = Lab.upgradeRack(data.rack);
  }
  if (Lab.valid(data?.rack)) {
    rack = data.rack;
    const p = data.prefs;
    if (p) {
      for (const k of ["sound","motion","tips"]) if (typeof p[k] === "boolean") prefs[k] = p[k];
      if (Object.hasOwn(Lab.colors,p.color)) prefs.color = p.color;
      if (p.side === "rear") prefs.side = p.side;
      if (p.cable === "power") prefs.cable = p.cable;
    }
  }
} catch { /* Use the in-memory game when storage is unavailable. */ }

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({rack,prefs}));
  } catch {
    $(".saved span").textContent = "Session only · saving unavailable";
  }
}

let audio, fan;
function startAudio() {
  if (!prefs.sound || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    fan = audio.createGain();
    fan.gain.value = 0;
    const noise = audio.createBuffer(1, audio.sampleRate*2, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;
    source.connect(filter).connect(fan).connect(audio.destination);
    source.start();
    updateFan();
  }
  if (audio.state === "suspended") audio.resume();
}
function updateFan() {
  if (!fan) return;
  const running = rack.on.filter(id => id !== "pdu").length;
  const volume = prefs.sound && !document.hidden ? Math.sqrt(running)*.052 : 0;
  fan.gain.setTargetAtTime(volume, audio.currentTime, volume ? .7 : .12);
}
function tick(freq=620, duration=.065) {
  if (!audio || !prefs.sound || document.hidden) return;
  const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  tone.type = "triangle";
  tone.frequency.value = freq;
  tone.frequency.exponentialRampToValueAtTime(freq*.72, now+duration);
  gain.gain.setValueAtTime(.10,now);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now+duration);
}
document.addEventListener("visibilitychange", updateFan);

const past = [];
const boots = new Map();
let selected = null, pending = null, gesture = null, noticeTimer;
const available = type => Object.keys(Lab.devices).filter(id => Lab.devices[id].type === type && !rack.slots.includes(id));
const live = id => rack.on.includes(id) && !boots.has(id);

function showNotice(message, persistent=false, disconnect=false) {
  clearTimeout(noticeTimer);
  const notice = $("#notice");
  notice.hidden = !message;
  $("#notice span").textContent = message;
  $("#notice .disconnect")?.remove();
  if (disconnect) {
    $("#notice button").insertAdjacentHTML("beforebegin", '<button class="disconnect">Disconnect</button>');
    $("#notice .disconnect").onclick = () => unplug(pending.wire);
  }
  if (!persistent && message) noticeTimer = setTimeout(promptAction, 2600);
}
function promptAction() {
  if (selected) {
    showNotice("Choose an empty slot for " + Lab.devices[selected].name, true);
    if (rack.slots.includes(selected)) {
      $("#notice button").insertAdjacentHTML("beforebegin",'<button class="disconnect">Remove</button>');
      $("#notice .disconnect").onclick = () => install(selected,-1);
    }
    return;
  }
  if (!pending) return showNotice("");
  const port = Lab.ports[pending.anchor];
  let hint;
  if (port === Lab.wall) {
    hint = rack.slots.includes("pdu") ? "Connect to AC IN on the PDU" : "Install the PDU to use the wall outlet";
  } else if (port === Lab.mains) {
    hint = "Connect to the wall outlet on the right";
  } else if (port.kind === "inlet") hint = "Choose a PDU outlet";
  else if (port.kind === "outlet") hint = "Choose a device power socket";
  else if (port.kind === "patch") {
    hint = port.side === "front" ? "Choose a switch port" : "Choose a server LAN port";
  } else if (!rack.slots.includes("panel")) {
    hint = "Install a patch panel to connect the switch and servers";
  } else {
    hint = "Choose a numbered port on the patch panel";
  }
  showNotice(hint, true, !!pending.wire);
}
function checkpoint(before = rack) {
  past.push(structuredClone(before));
  if (past.length > 80) past.shift();
}
function clearAction() {
  pending = null;
  selected = null;
  $("#preview").innerHTML = "";
  showNotice("");
}
function commit(freq, message="") {
  clearAction();
  for (const [id,timer] of boots) {
    if (!rack.on.includes(id)) {
      clearTimeout(timer);
      boots.delete(id);
    }
  }
  tick(freq);
  save();
  render();
  if (message) showNotice(message);
}
function undo() {
  if (!past.length) return;
  rack = past.pop();
  commit(430,"Undone");
}
function install(id, index) {
  if (index === rack.slots.indexOf(id)) return;
  if (index >= 0 && rack.slots[index]) return showNotice("That slot is already in use");
  checkpoint();
  Lab.move(rack, id, index);
  commit(245, index === -1 ? "Returned to inventory" : "");
  if (id === "pdu" && index !== -1 && !Lab.powered(rack, id)) {
    showNotice("On the rear, connect AC IN to the wall outlet");
  }
}
function power(id) {
  if (!Lab.powered(rack, id)) {
    tick(125);
    if (!rack.slots.includes("pdu")) return showNotice("Install the PDU for power");
    if (!Lab.powered(rack, "pdu")) return showNotice("On the rear, connect AC IN to the wall outlet");
    if (!rack.on.includes("pdu")) return showNotice("Turn on the PDU first");
    return showNotice("Connect power on the rear first");
  }
  checkpoint();
  if (rack.on.includes(id)) {
    rack.on = rack.on.filter(other => other !== id);
    Lab.trimPower(rack);
    commit(310);
  } else {
    rack.on.push(id);
    if (id !== "pdu") {
      boots.set(id,setTimeout(() => {
        boots.delete(id);
        tick(890,.13);
        render();
      },id === "switch" ? 1400 : 3100));
    }
    commit(650, id === "pdu" ? "" : "Starting " + Lab.devices[id].name + "…");
  }
}
function unplug(wire) {
  checkpoint();
  const wallCord = wire === Lab.wireAt(rack, Lab.wall.key);
  Lab.disconnect(rack, wire);
  commit(390, wallCord ? "PDU unplugged · Rack power off" : "Cable unplugged");
}
function beginConnection(key) {
  clearAction();
  const wire = Lab.wireAt(rack, key);
  const anchor = wire ? Lab.other(wire, key) : key;
  pending = { anchor, wire, start: key };
  prefs.cable = Lab.ports[key].type;
  tick();
  render();
  promptAction();
}
function finishConnection(key) {
  const {anchor, wire, start} = pending;
  if (key === start || key === anchor) { clearAction(); render(); return; }
  if (Lab.wireAt(rack,key)) return showNotice("That port is in use");
  if (!Lab.compatible(anchor, key)) {
    if ([anchor, key].includes(Lab.wall.key)) return showNotice("The wall cord connects to AC IN on the PDU");
    return showNotice("Choose a compatible port on another device");
  }
  checkpoint();
  Lab.connect(rack, anchor, key, wire?.color || prefs.color, wire);
  const wallCord = anchor === Lab.wall.key || key === Lab.wall.key;
  commit(1060, wallCord ? "PDU plugged in · Outlets on" : "");
}
function tipText() {
  const installed = rack.slots.filter(Boolean);
  const poweredDevices = installed.filter(id => id !== "pdu" && Lab.ports[id + ":in"]);

  if (!installed.length) return "Start with the PDU. It supplies power to the switch and servers.";
  if (!installed.includes("pdu")) return "Install the PDU to give your devices a source of power.";
  if (!Lab.powered(rack, "pdu")) return "On the rear, connect the PDU’s AC IN to the wall outlet on the right.";
  if (!rack.on.includes("pdu")) return "Press the PDU power button on the front to enable its outlets.";
  if (!poweredDevices.length) return "The PDU is connected to the wall. Add a switch and a server next.";
  if (poweredDevices.some(id => !Lab.powered(rack, id))) {
    return "On the rear, click a device’s power socket and then a free PDU outlet.";
  }
  if (poweredDevices.some(id => !rack.on.includes(id))) {
    return "Press the power buttons on the front to start your devices.";
  }
  if (!installed.includes("switch")) return "Add a switch to give your servers a network connection.";
  if (!installed.includes("panel")) return "Add the patch panel beside your switch. It needs no power.";
  if (!installed.some(id => Lab.devices[id].type === "server")) return "Add a server to connect to your switch.";

  for (const wire of rack.wires) {
    const route = Lab.trace(rack, wire.a);
    if (!route.panel) continue;
    if (!route.from) return `Connect panel port ${route.panel} on the front to a switch port.`;
    if (!route.to) return `Connect panel port ${route.panel} on the rear to a server. The numbers are mirrored.`;
  }
  if (!rack.wires.some(w => Lab.ports[w.a].side === "front")) {
    return "On the front, connect a switch port to a numbered patch panel port.";
  }
  return "Drag a cable to reshape it. Hover to trace both sides of the panel.";
}

function mountedDevice(id, slot) {
  if (!id) return "";
  const sockets = Object.values(Lab.ports)
    .filter(port => port.id === id && port.side === prefs.side)
    .map(port => {
      if (port.kind === "outlet") return portArt(port, rack.on.includes("pdu"));
      if (port.kind === "inlet") return portArt(port, Lab.powered(rack, id));
      const route = Lab.trace(rack, port.key);
      if (port.kind === "patch") {
        const opposite = port.side === "front" ? route.to : route.from;
        const remoteLead = opposite && Lab.wireAt(rack, opposite);
        return portArt(port, false, Lab.colors[remoteLead?.color]);
      }
      return portArt(port, Lab.linked(rack, route, boots));
    });

  return deviceArt(id, slot, prefs.side, rack.on.includes(id), boots.has(id), sockets.join(""));
}

function renderControls() {
  for (const card of $$(".card")) {
    const type = card.dataset.item;
    const quantity = available(type).length;
    card.disabled = quantity === 0;
    card.querySelector("b").textContent = "×" + quantity;
    card.setAttribute("aria-pressed", Lab.devices[selected]?.type === type);
  }

  for (const button of $$("[data-view]")) {
    button.setAttribute("aria-pressed", button.dataset.view === prefs.side);
  }
  for (const button of $$("[data-cable]")) {
    button.setAttribute("aria-pressed", button.dataset.cable === prefs.cable);
  }
  for (const button of $$("[data-color]")) {
    const chosen = prefs.cable === "ethernet" && button.dataset.color === prefs.color;
    button.setAttribute("aria-pressed", chosen);
  }
  $("[data-cable=ethernet] .art").outerHTML = cableThumbnail(false, Lab.colors[prefs.color]);

  $("#tip").hidden = !prefs.tips;
  $("#tip p").textContent = tipText();
  $("#undoBtn").disabled = !past.length;
  document.body.classList.toggle("reduced", prefs.motion);

  const soundButton = $("#soundBtn");
  soundButton.title = prefs.sound ? "Mute sound" : "Enable sound";
  soundButton.setAttribute("aria-label", soundButton.title);
  soundButton.querySelector("use").setAttribute("href", prefs.sound ? "#sound" : "#mute");
}

function deviceControlLabel(node) {
  const { port, button } = node.dataset;
  if (port) return Lab.ports[port].kind === "patch" ? connectionLabel(port) : Lab.ports[port].name;
  if (button) {
    const action = rack.on.includes(button) ? " power off" : " power on";
    return Lab.devices[button].name + action;
  }

  const id = node.parentElement.dataset.device;
  return "Move or remove " + Lab.devices[id].name;
}

function render() {
  renderControls();
  $("#emptyHint").style.display = rack.slots.some(Boolean) || selected ? "none" : "";
  for (const node of $$("[data-unit]")) {
    const i = Number(node.dataset.unit);
    node.setAttribute("tabindex",rack.slots[i] ? "-1" : "0");
    node.setAttribute("aria-hidden",!!rack.slots[i]);
    node.setAttribute("role","button");
    node.setAttribute("aria-label","Empty slot " + (6-i));
  }
  const outlet = prefs.side === "rear" ? wallOutletArt(Lab.wall) : "";
  $("#devices").innerHTML = rack.slots.map(mountedDevice).join("") + outlet;
  renderWires();
  for (const node of $$("#devices [data-port], #devices [data-button], #devices .face")) {
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", deviceControlLabel(node));
  }

  if (pending) {
    for (const port of $$("#devices [data-port]")) {
      const key = port.dataset.port;
      if (key === pending.anchor) port.classList.add("lit");
      if (!Lab.wireAt(rack,key) && Lab.compatible(pending.anchor,key)) port.classList.add("candidate");
    }
  }
  updateFan();
}

function world(event) {
  const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(stage.getScreenCTM().inverse());
  return {x:point.x,y:point.y};
}
function slotAt({x,y}) {
  if (x < 180 || x > 920 || y < 354 || y >= 738) return -1;
  return Math.floor((y-354)/64);
}
function portAt(point) {
  const wall = Lab.wall;
  if (prefs.side === wall.side && Math.abs(point.x - wall.x) <= 36 && Math.abs(point.y - wall.y) <= 49) {
    return wall.key;
  }
  const slot = rack.slots[slotAt(point)];
  if (!slot) return;
  return Object.keys(Lab.ports).find(k => {
    const p = Lab.ports[k];
    if (p.id !== slot || p.side !== prefs.side) return false;
    const halfWidth = p.type === "ethernet" ? 20 : 28;
    return Math.abs(p.x - point.x) <= halfWidth;
  });
}
function overInventory(event) {
  return $("#inventory").contains(document.elementFromPoint(event.clientX,event.clientY));
}
function selectDevice(id) {
  const prev = selected;
  clearAction();
  if (id !== prev) selected = id;
  tick(480);
  render();
  promptAction();
}
function startGesture(e) {
  if (e.button !== 0 || gesture || !e.isPrimary) return;
  startAudio();
  const item = e.target.closest("[data-item]:not(:disabled)");
  if (!item && !stage.contains(e.target)) return;
  const start = world(e);
  const target = e.target.closest("[data-port],[data-wire],[data-device],[data-button],[data-cat]");
  const data = target?.dataset || {};
  const g = {pid:e.pointerId, x:e.clientX, y:e.clientY, start, moved:false};
  const port = data.port || (pending && portAt(start));
  if (item) g.device = available(item.dataset.item)[0];
  else if (selected && slotAt(start) >= 0 && !rack.slots[slotAt(start)]) g.slot = slotAt(start);
  else if (port) g.port = port;
  else if (data.button) g.button = data.button;
  else if (data.wire !== undefined) g.index = Number(data.wire);
  else if (data.device) g.device = data.device;
  else if (data.cat) g.cat = true;
  else g.pan = {x:camera.x, y:camera.y};
  gesture = g;
  if (document.documentElement.setPointerCapture && e.isTrusted)
    document.documentElement.setPointerCapture(e.pointerId);
  clearHover();
}
function moveGesture(e) {
  if (!gesture) return hover(e);
  const g = gesture;
  if (e.pointerId !== g.pid) return;
  const dx = e.clientX-g.x, dy = e.clientY-g.y;
  const point = world(e);
  if (!g.moved) {
    if (Math.hypot(dx,dy)<5) return;
    g.moved = true;
    if (g.device) {
      clearAction();
      selected = g.device;
      render();
      $("#ghost").innerHTML = thumbnail(Lab.devices[g.device].type);
      $("#ghost").hidden = false;
    } else if (g.port && !pending) beginConnection(g.port);
    else if (g.index !== undefined) {
      clearAction();
      g.before = structuredClone(rack);
      g.at = bendAt(rack.wires[g.index],g.start);
    }
    document.body.classList.add("dragging");
  }
  if (g.device) {
    const slot = slotAt(point);
    const returning = overInventory(e) && rack.slots.includes(g.device);
    document.body.classList.toggle("returning",returning);
    $("#ghost").style.left = e.clientX+"px";
    $("#ghost").style.top = e.clientY+"px";
    $$(".active-slot").forEach(el => el.classList.remove("active-slot"));
    if (slot>=0 && !rack.slots[slot] && !returning) $("#slot"+slot).classList.add("active-slot");
  } else if (g.port && pending) previewCable(point);
  else if (g.index !== undefined) {
    const wire = rack.wires[g.index];
    wire.bends[prefs.side][g.at] = bendPosition(wire, point);
    renderWires();
  } else if (g.pan && camera.zoom>1) {
    const scale = stage.getScreenCTM().a;
    camera.x = g.pan.x - dx/scale;
    camera.y = g.pan.y - dy/scale;
    resize();
  }
}
function cleanGesture() {
  gesture = null;
  $("#preview").innerHTML = "";
  $("#ghost").hidden = true;
  $$(".active-slot").forEach(el => el.classList.remove("active-slot"));
  document.body.classList.remove("dragging","returning");
}
function cancel() {
  if (gesture?.before) rack = gesture.before;
  cleanGesture();
  clearAction();
  render();
}
let lastCableTap;
function endGesture(e) {
  const g = gesture;
  if (!g || g.pid !== e.pointerId) return;
  const point = world(e);
  cleanGesture();
  if (g.device) {
    if (!g.moved) return selectDevice(g.device);
    clearAction();
    const slot = slotAt(point);
    if (overInventory(e)) {
      if (rack.slots.includes(g.device)) return install(g.device,-1);
    } else if (slot>=0 && !rack.slots[slot]) return install(g.device,slot);
    else if (slot>=0 && rack.slots[slot] !== g.device) showNotice("That slot is already in use");
    render();
  } else if (g.port) {
    if (!pending) return beginConnection(g.port);
    if (!g.moved) return finishConnection(g.port);
    const dest = portAt(point);
    if (dest) finishConnection(dest);
    else if (pending.wire && g.port === pending.start) unplug(pending.wire);
    else promptAction();
  } else if (g.index !== undefined) {
    const wire = rack.wires[g.index];
    if (g.moved) {
      checkpoint(g.before);
      commit(300);
      $('[data-wire="'+g.index+'"]').classList.add("settle");
    } else if (lastCableTap?.wire === wire && performance.now()-lastCableTap.time < 410) {
      checkpoint();
      wire.bends = {};
      commit(540,"Cable route reset");
      lastCableTap = null;
    } else {
      lastCableTap = {wire,time:performance.now()};
      showNotice(connectionLabel(wire.a));
    }
  } else if (g.slot !== undefined && selected) install(selected,g.slot);
  else if (g.button) power(g.button);
  else if (g.cat) {
    tick(560,.24);
    showNotice("Keeping the servers warm ♥");
  } else if (!g.moved) {
    if (!pending && !selected && slotAt(point)>=0) showNotice("Choose a device from Inventory");
    else cancel();
  }
}
// Follow a connection through the passive panel, even when the socket
// on this side is empty. The same path is shown on hover and on tap.
function connectionLabel(key) {
  const route = Lab.trace(rack, key);
  const first = Lab.ports[route.from]?.name;
  const last = Lab.ports[route.to]?.name;

  if (route.panel) {
    const path = [first || "Front open", "Panel " + route.panel, last || "Rear open"];
    const status = Lab.linked(rack, route, boots) ? "Linked" : "Offline";
    return path.join("  ↔  ") + (first && last ? " · " + status : "");
  }
  if (!last) return first;
  const path = first + "  ↔  " + last;
  if (Lab.ports[key].type === "power") return path;
  return path + (Lab.linked(rack, route, boots) ? " · Linked" : " · Offline");
}

function highlightPath(key) {
  const route = Lab.trace(rack, key);
  const keys = [route.from, route.to];
  if (route.panel) {
    keys.push(Lab.panelKey("front", route.panel), Lab.panelKey("rear", route.panel));
  }

  for (const port of keys.filter(Boolean)) {
    $$('[data-port="' + port + '"]').forEach(node => node.classList.add("hovered"));
    const wire = Lab.wireAt(rack, port);
    if (wire) {
      const index = rack.wires.indexOf(wire);
      $('[data-wire="' + index + '"]')?.classList.add("hovered");
    }
  }
}

function clearHover() {
  $("#tooltip").hidden = true;
  $$(".hovered").forEach(el => el.classList.remove("hovered"));
}
function hover(e) {
  clearHover();
  $("#preview").innerHTML = "";
  if (e.pointerType === "touch" || !stage.contains(e.target)) return;
  const pos = world(e);
  if (pending && pos.x > 150 && pos.x < Lab.wall.x + 40 && pos.y > 314 && pos.y < 780) {
    previewCable(pos);
  }
  const node = e.target.closest("[data-port],[data-wire],[data-device],[data-button]");
  if (!node) return;
  const { port, wire, device, button } = node.dataset;
  const key = port || rack.wires[wire]?.a;
  let message;
  if (key) {
    highlightPath(key);
    message = connectionLabel(key);
  } else if (device === "panel") {
    message = "Patch panel · Passive";
  } else if (device || button) {
    const id = device || button;
    const status = boots.has(id) ? "Starting…" : live(id) ? "On" : Lab.powered(rack,id) ? "Off" : "No power";
    message = Lab.devices[id].name + " · " + status;
    if (button && Lab.powered(rack, id)) {
      message = Lab.devices[id].name + (rack.on.includes(id) ? " · Turn off" : " · Turn on");
    }
  }
  if (message) {
    const tip = $("#tooltip");
    tip.textContent = message;
    tip.hidden = false;
    tip.style.top = Math.max(4, e.clientY - tip.offsetHeight - 15) + "px";
    tip.style.left = clamp(e.clientX-tip.offsetWidth/2,4,innerWidth-tip.offsetWidth-4)+"px";
  }
}
document.addEventListener("pointerdown",startGesture);
document.addEventListener("pointermove",moveGesture);
document.addEventListener("pointerup",endGesture);
document.addEventListener("pointercancel",e=>{if (gesture?.pid === e.pointerId) cancel()});
window.addEventListener("blur",()=>{ if (gesture) cancel(); clearHover(); });


for (const btn of $$(".card")) {
  btn.onclick = e => {
    if (e.detail === 0 && !btn.disabled) selectDevice(available(btn.dataset.item)[0]);
  };
}
function flip(side) {
  if (side !== prefs.side && pending) clearAction();
  prefs.side = side;
  $("#preview").innerHTML = "";
  tick(465);
  save();
  render();
  promptAction();
}
for (const btn of $$("[data-view]")) btn.onclick = () => flip(btn.dataset.view);
function cableMode(type, color) {
  if (selected || (pending && Lab.ports[pending.anchor].type !== type)) clearAction();
  if (color) prefs.color = color;
  prefs.cable = type;
  if (type === "power") prefs.side = "rear";
  tick(735);
  render();
  save();
  if (pending) return;

  if (type === "power") {
    if (!rack.slots.includes("pdu")) return showNotice("Install the PDU first");
    if (!Lab.powered(rack, "pdu")) {
      highlightSockets([Lab.wall, Lab.mains]);
      return showNotice("Connect AC IN to the wall outlet on the right");
    }
    showNotice("Connect a device power socket to a PDU outlet");
  } else if (!rack.slots.includes("panel")) {
    showNotice("Add a patch panel to connect the switch and servers");
  } else {
    showNotice(prefs.side === "front" ? "Connect the switch to the panel" : "Connect a panel port to a server");
  }

  const visible = Object.values(Lab.ports).filter(port =>
    Lab.present(rack, port) && port.type === type && port.side === prefs.side
  );
  highlightSockets(visible);
}

function highlightSockets(ports) {
  for (const port of ports) {
    if (!Lab.wireAt(rack, port.key)) {
      $('#devices [data-port="' + port.key + '"]').classList.add("candidate");
    }
  }
}

for (const btn of $$("[data-color]")) btn.onclick = () => cableMode("ethernet",btn.dataset.color);
for (const btn of $$("[data-cable]")) btn.onclick = () => cableMode(btn.dataset.cable);
function zoom(amount) {
  camera.zoom = clamp(camera.zoom+amount,1,2.5);
  resize();
  tick(535);
}
$("#zoomIn").onclick = () => zoom(.25);
$("#zoomOut").onclick = () => zoom(-.25);
$("#zoomReset").onclick = () => zoom(1-camera.zoom);
$("#notice button").onclick = cancel;
$("#undoBtn").onclick = undo;
function changeSound() {
  prefs.sound = !prefs.sound;
  startAudio();
  tick(705);
  render();
  save();
}
$("#soundBtn").onclick = changeSound;
$("#helpBtn").onclick = () => $("#helpDialog").showModal();
$("#settingsBtn").onclick = () => {
  $("#audioSetting").checked = prefs.sound;
  $("#motionSetting").checked = prefs.motion;
  $("#tipsSetting").checked = prefs.tips;
  $("#clearBtn").disabled = !rack.slots.some(Boolean);
  $("#settingsDialog").showModal();
};
$("#audioSetting").onchange = changeSound;
$("#motionSetting").onchange = () => {prefs.motion = !prefs.motion;render();save();};
$("#tipsSetting").onchange = () => {prefs.tips = !prefs.tips;render();save();};
$("#clearBtn").onclick = () => {
  checkpoint();
  rack = Lab.blank();
  $("#settingsDialog").close();
  commit(320,"Rack emptied");
};
document.addEventListener("keydown", e => {
  if ($("dialog[open]")) return;
  if (e.key === "Escape") cancel();
  if (gesture) return;
  if (stage.contains(e.target) && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    if (e.repeat) return;
    startAudio();
    const {unit,button,port} = e.target.dataset;
    if (port) {
      if (pending) finishConnection(port);
      else beginConnection(port);
      $('#devices [data-port="'+port+'"]').focus();
    } else if (button) {
      power(button);
      $('[data-button="'+button+'"]').focus();
    } else if (unit !== undefined && selected) {
      const id = selected;
      install(id,Number(unit));
      $('[data-device="'+id+'"] .face').focus();
    } else if (e.target.matches(".face")) {
      selectDevice(e.target.parentElement.dataset.device);
      $('[data-unit][tabindex="0"]')?.focus();
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo();
  }
});
render();
save();
