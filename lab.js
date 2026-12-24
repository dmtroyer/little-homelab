// Only rack contents, cabling and settings persist. Boot timers and undo are per session.
const Lab = (() => {
  const devices = {
    switch: { type: "switch", name: "Switch" },
    panel: { type: "panel", name: "Patch panel" },
    server1: { type: "server", name: "Server 1" },
    server2: { type: "server", name: "Server 2" },
    server3: { type: "server", name: "Server 3" },
    pdu: { type: "pdu", name: "PDU" }
  };
  const colors = {
    Teal: "#49ccb7", Blue: "#62a6fc", Purple: "#b290f0", Pink: "#ef89b4",
    Red: "#f76961", Orange: "#f9a456", Yellow: "#ffda57", Green: "#89cf71"
  };
  const blank = () => ({ slots: Array(6).fill(null), on: [], wires: [] });

  // Front and rear panel sockets accept independent plugs. Their numbers
  // identify the physical couplers, even when viewed from the other side.
  // The wall is a fixed part of the room and never occupies a rack slot.
  const wall = {
    id: "wall", key: "wall:1", kind: "wall", type: "power", name: "Wall outlet",
    side: "rear", x: 979, y: 606
  };
  const ports = { [wall.key]: wall };
  const panelKey = (side, number) => `panel:${side}:${number}`;
  const labels = { outlet: "Outlet", inlet: "Power", lan: "LAN", patch: "Port" };

  function addPorts(id, count, kind, side, firstX, spacing) {
    const socketOffset = side === "front" ? -6 : 6;
    for (let number = 1; number <= count; number++) {
      const suffix = kind === "inlet" ? "in" : number;
      const key = kind === "patch" ? panelKey(side, number) : `${id}:${suffix}`;
      const label = labels[kind] + (count === 1 ? "" : " " + number);

      ports[key] = {
        id, key, kind, side, number,
        type: kind === "lan" || kind === "patch" ? "ethernet" : "power",
        x: firstX + (number - 1) * spacing,
        y: kind === "patch" ? socketOffset : 0,
        name: devices[id].name + " · " + label
      };
    }
  }

  addPorts("panel", 12, "patch", "front", 335, 40);
  addPorts("panel", 12, "patch", "rear", 765, -40);
  addPorts("pdu", 6, "outlet", "rear", 286, 77);
  addPorts("pdu", 1, "inlet", "rear", 821, 0);
  const mains = ports["pdu:in"];
  mains.name = "PDU · AC IN";

  addPorts("switch", 12, "lan", "front", 335, 40);
  for (const [id, device] of Object.entries(devices)) {
    if (device.type === "server") addPorts(id, 2, "lan", "rear", 680, 52);
    if (device.type === "server" || device.type === "switch") {
      addPorts(id, 1, "inlet", "rear", 302, 0);
    }
  }

  function present(rack, port) {
    return port === wall || rack.slots.includes(port.id);
  }

  function compatible(a, b) {
    if (!Object.hasOwn(ports, a) || !Object.hasOwn(ports, b)) return false;
    const one = ports[a];
    const two = ports[b];
    if (one.side !== two.side || one.id === two.id || one.type !== two.type) return false;
    if (one === wall || two === wall) return one === mains || two === mains;
    return one.type === "ethernet" || one.kind !== two.kind;
  }

  const wireAt = (rack, key) => rack.wires.find(w => w.a === key || w.b === key);
  const other = (wire, key) => wire.a === key ? wire.b : wire.a;

  function neighbor(rack, key) {
    const wire = wireAt(rack, key);
    return wire && other(wire, key);
  }

  // Only one panel can be installed. There is at most one coupler to
  // traverse, and either half of the connection may still be empty.
  function trace(rack, key) {
    const peer = neighbor(rack, key);
    const socket = ports[key].kind === "patch" ? ports[key] : ports[peer];
    if (socket?.kind !== "patch") return { from: key, to: peer };

    return {
      panel: socket.number,
      from: neighbor(rack, panelKey("front", socket.number)),
      to: neighbor(rack, panelKey("rear", socket.number))
    };
  }

  function linked(rack, route, booting) {
    return [route.from, route.to].every(key => {
      const port = ports[key];
      return port?.kind === "lan" && rack.on.includes(port.id) && !booting?.has(port.id);
    });
  }

  function powered(rack, id) {
    if (!rack.slots.includes(id)) return false;
    if (!wireAt(rack, mains.key)) return false;
    if (id === "pdu") return true;
    return rack.on.includes("pdu") && !!wireAt(rack, id + ":in");
  }

  function trimPower(rack) {
    rack.on = rack.on.filter(id => powered(rack, id));
  }

  function move(rack, id, index) {
    if (!devices[id] || (index !== -1 && rack.slots[index] !== null)) return false;
    const old = rack.slots.indexOf(id);
    if (old !== -1) rack.slots[old] = null;

    if (index === -1) {
      rack.wires = rack.wires.filter(w => ports[w.a].id !== id && ports[w.b].id !== id);
      trimPower(rack);
    } else {
      rack.slots[index] = id;
    }
    return true;
  }

  function connect(rack, a, b, color, replace = null) {
    if (replace && !rack.wires.includes(replace)) return false;
    if (!compatible(a, b)) return false;

    for (const key of [a, b]) {
      const existing = wireAt(rack, key);
      if (!present(rack, ports[key]) || (existing && existing !== replace)) return false;
    }

    if (ports[a].type === "power") color = "Black";
    else if (!Object.hasOwn(colors, color)) return false;

    if (replace) rack.wires.splice(rack.wires.indexOf(replace), 1);
    rack.wires.push({ a, b, color, bends: {} });
    if ((a === wall.key || b === wall.key) && !rack.on.includes("pdu")) {
      rack.on.push("pdu");
    }
    trimPower(rack);
    return true;
  }

  function disconnect(rack, wire) {
    const index = rack.wires.indexOf(wire);
    if (index === -1) return;
    rack.wires.splice(index, 1);
    trimPower(rack);
  }

  function validWire(wire) {
    if (!wire || !compatible(wire.a, wire.b)) return false;
    const power = ports[wire.a].type === "power";
    if (power ? wire.color !== "Black" : !Object.hasOwn(colors, wire.color)) return false;
    if (!wire.bends || typeof wire.bends !== "object") return false;

    return Object.values(wire.bends).every(route =>
      Array.isArray(route) && route.every(p => Number.isFinite(p?.x) && Number.isFinite(p?.y))
    );
  }

  function valid(rack) {
    if (!Array.isArray(rack?.slots) || rack.slots.length !== 6 ||
        !Array.isArray(rack.on) || !Array.isArray(rack.wires)) return false;
    const ids = rack.slots.filter(id => id !== null);
    if (ids.some(id => typeof id !== "string" || !Object.hasOwn(devices, id))) return false;
    if (new Set(ids).size !== ids.length) return false;

    const used = new Set();
    for (const wire of rack.wires) {
      if (!validWire(wire)) return false;
      for (const key of [wire.a, wire.b]) {
        if (used.has(key) || !present(rack, ports[key])) return false;
        used.add(key);
      }
    }
    return rack.on.every(id => ids.includes(id) && powered(rack, id));
  }

  function upgradeRack(saved) {
    const rack = structuredClone(saved);
    // Pre-v3 PDUs had an implicit wall feed. Keep the original switch state.
    if (rack.slots.includes("pdu") && !wireAt(rack, mains.key)) {
      rack.wires.push({ a: wall.key, b: mains.key, color: "Black", bends: {} });
    }

    // Version 1 ran a single lead around the rack. Reuse the switch port
    // number for the coupler and let the two new leads find fresh routes.
    const crossesRack = wire => ports[wire.a].side !== ports[wire.b].side;
    const oldLeads = rack.wires.filter(crossesRack);
    if (!oldLeads.length) return rack;

    const switchSlot = rack.slots.indexOf("switch");
    const empty = rack.slots.map((id, i) => i).filter(i => rack.slots[i] === null);
    const distance = i => Math.abs(i - switchSlot);
    empty.sort((a, b) => distance(a) - distance(b) || b - a);
    if (!move(rack, "panel", empty[0])) return null;

    rack.wires = rack.wires.filter(wire => !crossesRack(wire));
    for (const wire of oldLeads) {
      const front = ports[wire.a].side === "front" ? wire.a : wire.b;
      const rear = other(wire, front);
      const number = ports[front].number;
      if (!connect(rack, front, panelKey("front", number), wire.color)) return null;
      if (!connect(rack, panelKey("rear", number), rear, wire.color)) return null;
    }
    return rack;
  }

  return {
    devices, colors, ports, wall, mains, present, blank, compatible, wireAt, other, panelKey, trace,
    linked, powered, trimPower, move, connect, disconnect, valid, upgradeRack
  };
})();
