// Run after lab.js, in a browser or a standalone JavaScript shell.
(() => {
  let count = 0;
  function check(value, message) {
    if (!value) throw new Error(message);
    count++;
  }

  const rack = Lab.blank();
  check(Lab.valid(rack) && rack.slots.every(slot => slot === null), "New rack is empty");
  check(Lab.move(rack, "switch", 0), "Mount switch");
  check(!Lab.move(rack, "server1", 0), "Occupied slot rejected");
  check(!Lab.move(rack, "server1", 6), "Outside rack rejected");
  check(!Lab.connect(rack, "server1:1", "server2:1", "Blue"), "Missing servers rejected");
  Lab.move(rack, "server1", 3);
  const wall = Lab.wall.key;
  const mains = Lab.mains.key;
  check(!Lab.connect(rack, mains, wall), "Cannot plug in unmounted PDU");
  Lab.move(rack, "pdu", 5);
  check(!Lab.powered(rack, "pdu") && !rack.on.length, "Fresh PDU starts unplugged");
  check(!Lab.connect(rack, wall, "server1:in"), "Server cannot bypass the PDU");
  check(!Lab.connect(rack, "pdu:1", wall), "Wall cannot feed a PDU output");
  check(!Lab.connect(rack, mains, "switch:in"), "PDU input is not an output");
  check(Lab.connect(rack, mains, wall), "Connect AC IN to the wall");
  check(Lab.powered(rack, "pdu") && rack.on.includes("pdu"), "Plugging in enables the PDU");
  check(!Lab.connect(rack, wall, mains), "A second wall cord is rejected");
  check(!Lab.powered(rack, "server1"), "Server needs its own power lead");
  check(!Lab.connect(rack, "server1:1", "pdu:1", "Blue"), "Incompatible sockets rejected");
  check(!Lab.connect(rack, "server1:in", "switch:in"), "Two inlets rejected");
  check(!Lab.connect(rack, "server1:1", "server1:2", "Pink"), "Self connection rejected");
  check(Lab.connect(rack, "pdu:1", "server1:in"), "Connect server power");
  check(!Lab.connect(rack, "pdu:1", "switch:in"), "Busy outlet rejected");
  check(Lab.connect(rack, "switch:in", "pdu:2"), "Connect switch power from inlet");
  check(Lab.powered(rack, "switch") && Lab.powered(rack, "server1"), "Both devices have power");
  rack.on.push("switch", "server1");

  const oldRack = JSON.parse(JSON.stringify(rack));
  const wallCord = Lab.wireAt(oldRack, wall);
  oldRack.wires = oldRack.wires.filter(wire => wire !== wallCord);
  const previous = Lab.upgradeRack(oldRack);
  check(!previous.slots.includes("panel"), "No panel added without cross-rack cables");
  check(Lab.valid(previous) && Lab.powered(previous, "server1"), "Old racks retain wall power");
  check(!Lab.valid(oldRack), "Reject active rack without a wall cord");
  const switchedOff = Lab.upgradeRack({ ...oldRack, on: [] });
  check(Lab.powered(switchedOff, "pdu") && !switchedOff.on.length, "Keep switched-off PDU off during migration");
  oldRack.wires.push(
    { a: "server1:1", b: "switch:12", color: "Pink", bends: { rear: [{ x: 777, y: 412 }] } },
    { a: "switch:2", b: "server1:2", color: "Teal", bends: {} }
  );
  const upgraded = Lab.upgradeRack(oldRack);
  check(Lab.valid(upgraded) && upgraded.slots[1] === "panel", "Migrate to the slot below the switch");
  check(upgraded.on.length === 3 && upgraded.wires.length === 7, "Migration keeps power and splits each lead");
  check(Lab.trace(upgraded, "switch:12").to === "server1:1", "Migrate server-first cable");
  check(Lab.trace(upgraded, "server1:2").from === "switch:2", "Migrate switch-first cable");
  check(Lab.wireAt(upgraded, "panel:rear:12").color === "Pink", "Keep cable color");
  check(!oldRack.slots.includes("panel") && oldRack.wires.length === 4, "Original saved rack unchanged");

  check(!Lab.connect(rack, "switch:1", "server1:1", "Blue"), "Direct cross-rack cable rejected");
  check(!Lab.connect(rack, "switch:1", "panel:front:1", "Blue"), "Panel must be mounted");
  check(Lab.move(rack, "panel", 1), "Mount passive panel");
  check(!Lab.ports["panel:in"] && !Lab.powered(rack, "panel"), "Panel needs no power");
  for (let number = 1; number <= 12; number++) {
    const front = Lab.ports[Lab.panelKey("front", number)];
    const rear = Lab.ports[Lab.panelKey("rear", number)];
    check(front.x + rear.x === 1100, "Mirrored positions for port " + number);
  }

  const front = "panel:front:4";
  const rear = "panel:rear:4";
  const linked = (key, boots) => Lab.linked(rack, Lab.trace(rack, key), boots);
  check(!Lab.connect(rack, "switch:2", rear, "Blue"), "Switch requires a front port");
  check(!Lab.connect(rack, front, "server1:1", "Blue"), "Server requires a rear port");
  check(Lab.connect(rack, "switch:1", front, "Orange"), "Switch can use any panel number");
  check(!linked("switch:1"), "Half-patched link stays dark");
  check(Lab.trace(rack, rear).from === "switch:1", "Empty rear jack reveals front endpoint");
  check(Lab.connect(rack, "server1:1", "panel:rear:5", "Blue"), "Patch server into another port");
  check(!linked("switch:1") && !linked("server1:1"), "Mismatched numbers stay separate");
  const lead = Lab.wireAt(rack, "server1:1");
  check(Lab.connect(rack, "server1:1", rear, lead.color, lead), "Move rear plug to matching port");
  check(!Lab.wireAt(rack, "panel:rear:5") && rack.wires.length === 5, "No abandoned plug");
  check(linked("switch:1") && linked("server1:1"), "Both active ends see the same link");
  check(!linked("switch:1", new Set(["server1"])), "Wait for the server to boot");
  check(!linked("server1:1", new Set(["switch"])), "Wait for the switch to boot");
  check(!Lab.connect(rack, front, "switch:2", "Teal"), "Occupied panel jack rejected");

  Lab.wireAt(rack, rear).bends.rear = [{ x: 420, y: 460 }];
  Lab.move(rack, "panel", 2);
  check(linked("switch:1") && Lab.valid(rack), "Rearrangement retains connections");
  const copy = JSON.parse(JSON.stringify(rack));
  check(Lab.valid(copy) && Lab.wireAt(copy, rear).bends.rear[0].x === 420, "Save round trip");
  copy.wires.push(copy.wires[0]);
  check(!Lab.valid(copy), "Duplicate saved plug rejected");

  Lab.disconnect(rack, Lab.wireAt(rack, wall));
  check(!rack.on.length && !linked("switch:1"), "Pulling the wall cord shuts down all devices and links");
  check(!Lab.powered(rack, "server1") && !Lab.powered(rack, "pdu"), "No lingering power after unplugging");
  check(rack.wires.length === 4 && Lab.valid(rack), "All other cables stay in place");
  check(Lab.connect(rack, wall, mains), "Connect starting at the wall");
  check(rack.on.length === 1 && Lab.powered(rack, "server1"), "Reconnect without rebooting devices");
  Lab.move(rack, "pdu", 4);
  check(Lab.powered(rack, "server1") && Lab.valid(rack), "Moving the PDU keeps its wall cord");
  rack.on.push("switch", "server1");

  Lab.move(rack, "pdu", -1);
  check(!Lab.wireAt(rack, wall), "Removing the PDU frees the wall outlet");
  check(!rack.on.length && !linked("switch:1") && rack.wires.length === 2, "Power loss leaves both Ethernet cables in place");
  Lab.move(rack, "panel", -1);
  check(!rack.wires.length && Lab.valid(rack), "Removing the panel returns cables on both sides");

  const summary = count + " checks passed";
  if (typeof document !== "undefined") document.querySelector("output").textContent = summary;
  else if (typeof print === "function") print(summary);
  else console.log(summary);
})();
