"use strict";

// Both ends of a cable are always on the same face of the rack.
function portPosition(key) {
  const port = Lab.ports[key];
  if (port === Lab.wall) return { x: port.x, y: port.y, key };
  const slot = rack.slots.indexOf(port.id);
  return { x: port.x, y: unitY(slot) + port.y, key };
}

const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const coord = point => point.x + " " + point.y;

function endpointHandle(point, next, isPatch) {
  const span = distance(point, next);

  // Short patch cords need only a gentle bow to clear neighboring jacks.
  if (isPatch) {
    const aligned = Math.abs(point.x - next.x) < 30;
    const bow = aligned ? Math.min(span * .32, 44) : 0;
    return {
      x: point.x + bow,
      y: point.y + (next.y - point.y) * .36 + Math.min(span * .12, 30)
    };
  }

  // The wall cord hangs outside the rack. Its arc follows the PDU when
  // it moves, and a hand-placed bend still takes priority.
  if (point.key === Lab.wall.key) {
    return { x: point.x, y: point.y + Math.min(155, span * .86) };
  }
  if (point.key === Lab.mains.key && next.key === Lab.wall.key) {
    const drop = Math.max(0, point.y - next.y);
    return { x: point.x + 125, y: point.y + 25 + drop * .55 };
  }

  // Give longer power leads room to pass beside the panel. Dragging a
  // bend replaces this default arc without introducing a fixed waypoint.
  if (Math.abs(point.y - next.y) > 120 && next.key && Lab.ports[point.key]?.type === "power") {
    const inlet = Lab.ports[point.key].kind === "inlet";
    const across = Math.abs(point.x - next.x);
    const offset = inlet ? 90 + across * .16 : across * .8;
    return { x: point.x - offset, y: point.y + (next.y - point.y) * (inlet ? .48 : -.22) };
  }

  const offset = Math.abs(point.x - next.x) < 55 ? -Math.min(span, 78) : 0;
  const drop = Math.min(clamp(span * .26, 42, 112), span * .75);
  return { x: point.x + offset, y: point.y + drop };
}

// Use the same curve segments for drawing and finding which bend to drag.
function cableSegments(start, end, bends = []) {
  const points = [start, ...bends, end];
  const isPatch = [start, end].some(p => Lab.ports[p.key]?.kind === "patch");
  const segments = [];

  for (let i = 0; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const a = points[i];
    const b = points[i + 1];
    const next = points[i + 2];

    // Shared tangents keep the curve smooth through hand-placed bends.
    const left = prev
      ? { x: a.x + (b.x - prev.x) / 6, y: a.y + (b.y - prev.y) / 6 }
      : endpointHandle(a, b, isPatch);
    const right = next
      ? { x: b.x - (next.x - a.x) / 6, y: b.y - (next.y - a.y) / 6 }
      : endpointHandle(b, a, isPatch);

    segments.push({ start: a, curve: `C${coord(left)} ${coord(right)} ${coord(b)}` });
  }
  return segments;
}

function cablePath(start, end, bends) {
  const segments = cableSegments(start, end, bends);
  return "M" + coord(start) + " " + segments.map(segment => segment.curve).join(" ");
}

function bendPosition(wire, point) {
  const wallCord = wire.a === Lab.wall.key || wire.b === Lab.wall.key;
  return {
    x: clamp(point.x, 168, wallCord ? Lab.wall.x + 28 : 932),
    y: clamp(point.y, 327, 778)
  };
}

function bendAt(wire, start) {
  const route = wire.bends[prefs.side] ||= [];
  const existing = route.findIndex(point => distance(point, start) < 25);
  if (existing >= 0) return existing;

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const segments = cableSegments(portPosition(wire.a), portPosition(wire.b), route);
  let closest = Infinity;
  let at = 0;

  segments.forEach((segment, index) => {
    path.setAttribute("d", "M" + coord(segment.start) + " " + segment.curve);
    const length = path.getTotalLength();
    for (let t = 0; t <= length; t += 5) {
      const delta = distance(path.getPointAtLength(t), start);
      if (delta < closest) {
        at = index;
        closest = delta;
      }
    }
  });

  route.splice(at, 0, start);
  return at;
}

function wireColor(name) {
  return Lab.colors[name] || "#403e50";
}

function cord(path, color) {
  return `<path class="outline" d="${path}" stroke="#161421" stroke-width="14"/>
    <path d="${path}" stroke="${color}" stroke-width="9"/>
    <path d="${path}" stroke="#fff" stroke-opacity=".24" transform="translate(0 -2)" stroke-width="2"/>`;
}

function plugArt({ x, y, key }, color) {
  if (key === Lab.wall.key) {
    return `<g data-port="${key}" transform="translate(${x} ${y})">
      <rect x="-8" y="9" width="16" height="21" rx="5" fill="#403e50" stroke="#201c2c" stroke-width="3"/>
      <circle class="ring" r="21" fill="#403e50" stroke="#201c2c" stroke-width="4"/>
      <path d="M-14-6Q-9-19 6-14" fill="none" stroke="#767789" stroke-width="4" stroke-linecap="round"/>
      <path d="M-7-3H7M-7 3H7M-5 23H5" stroke="#292837" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  }

  const size = Lab.ports[key].type === "power" ? 18 : 11;
  return `<g data-port="${key}" transform="translate(${x} ${y})">
    <rect class="ring" x="${-size}" y="-10" width="${size * 2}" height="22" rx="4" fill="${color}" stroke="#201c2c" stroke-width="3"/>
    <path d="M-6-3h12M-6 3h12" stroke="#ffffff77" stroke-width="3" stroke-linecap="round"/>
    <rect x="-18" y="-15" width="36" height="30" fill="transparent"/>
  </g>`;
}

function renderWires() {
  let cords = "";
  let plugs = "";
  rack.wires.forEach((wire, index) => {
    if (Lab.ports[wire.a].side !== prefs.side) return;
    const start = portPosition(wire.a);
    const end = portPosition(wire.b);
    const path = cablePath(start, end, wire.bends[prefs.side]);
    const color = wireColor(wire.color);
    const opacity = pending?.wire === wire ? .46 : 1;

    cords += `<g data-wire="${index}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}">
      <path d="${path}" stroke="transparent" stroke-width="24"/>
      ${cord(path, color)}
    </g>`;
    plugs += plugArt(start, color) + plugArt(end, color);
  });

  // Plugs stay interactive even where two leads cross.
  $("#wires").innerHTML = cords + plugs;
}

function previewCable(point) {
  const { anchor, wire } = pending;
  const port = Lab.ports[anchor];
  const color = wireColor(wire?.color || (port.type === "power" ? "Black" : prefs.color));
  const target = portAt(point);
  const end = Lab.compatible(anchor, target) ? portPosition(target) : point;

  $("#preview").innerHTML = `<g fill="none" stroke-linecap="round" opacity=".8">
    ${cord(cablePath(portPosition(anchor), end), color)}
    <circle cx="${end.x}" cy="${end.y}" r="9" fill="${color}" stroke="#171627" stroke-width="3"/>
  </g>`;
}
