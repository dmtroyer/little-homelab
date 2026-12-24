const unitY = i => 386 + i * 64;

function screw(x,y) {
  return `<g transform="translate(${x} ${y})" stroke="#252435" stroke-width="2">
    <circle r="6" fill="#aaa7ae"/><path d="M-3 0h6M0-3v6" stroke-linecap="round"/>
  </g>`;
}

function rackArt() {
  return `<defs>
    ${shade("frame", "#737385", "#414050")}
    ${shade("rail", "#535264", "#3f4051")}
    ${shade("slot", "#242535", "#313144")}
    ${shade("steel", "#737889", "#535769")}
    ${shade("drive", "#555668", "#404054")}
    <pattern id="vents" width="10" height="10" patternUnits="userSpaceOnUse">
      <circle cx="2.5" cy="2.5" r="2.1" fill="#161726"/><circle cx="7.5" cy="7.5" r="2.1" fill="#161726"/>
    </pattern>
    <radialGradient id="glow"><stop stop-color="#7efdbc" stop-opacity=".8"/><stop offset="1" stop-color="#56efab" stop-opacity="0"/></radialGradient>
  </defs>
  <g stroke-linejoin="round">
    ${[205,811].map(x=>`<rect x="${x}" y="745" rx="9" width="84" height="46" fill="#363342" stroke="#282334" stroke-width="6"/><path d="M${x+9} 779h66" stroke="#514655" stroke-width="4"/>`).join("")}
    <rect x="166" y="332" width="768" height="435" rx="23" fill="#373547" stroke="#2b2432" stroke-width="7"/>
    <rect x="170" y="334" width="760" height="425" rx="19" fill="url(#frame)"/>
    <path d="M175 490V356Q175 339 192 339H909Q925 339 925 356V490" fill="none" stroke="#a6a1a8" stroke-width="5"/>
    <path d="M173 726v12q0 18 20 18h714q20 0 20-18v-12" fill="none" stroke="#312d40" stroke-width="5"/>
    <rect x="188" y="350" width="724" height="392" rx="9" fill="#1b192a" stroke="#292738" stroke-width="5"/>
    ${[193,871].map(x=>`<rect x="${x}" y="354" width="36" height="384" rx="3" fill="url(#rail)"/>`).join("")}
    ${[181,919].map(x=>screw(x,347)+screw(x,745)).join("")}
    <path d="M204 342h124m533 406h36" fill="none" stroke="#c7c3c7" stroke-width="3" opacity=".45" stroke-linecap="round"/>
    ${repeat(6, i => `<g transform="translate(0 ${unitY(i)})" data-unit="${i}">
      <rect x="230" y="-30" width="640" height="61" rx="2" fill="url(#slot)"/>
      <path d="M239 29h622" stroke="#444253" stroke-width="2"/>
      <path d="M232-30h636v4H232" fill="#1a1928" opacity=".6"/>
      ${[248,772].map(x=>`<rect x="${x}" y="-16" width="80" height="32" fill="url(#vents)" opacity=".46"/>`).join("")}
      ${[216,874].map(x=>repeat(3,n=>`<rect x="${x}" y="${n*19-25}" width="10" height="12" rx="1.8" fill="#888597"/>
        <rect x="${x}" y="${n*19-26}" width="10" height="12" rx="1.8" fill="#191b2b"/>`)).join("")}
      <text x="204" y="6" text-anchor="middle" font-size="17" font-weight="bold" fill="#efe6e0">${6-i}</text>
      <path d="M194 31h34m644 0h34" stroke="#201e2e" stroke-width="2"/>
      <rect x="192" y="-31" width="716" height="62" fill="transparent" rx="6" id="slot${i}"/>
    </g>`)}
    <g id="emptyHint" pointer-events="none">
      <rect x="239" y="361" width="622" height="50" rx="10" fill="#92dbcd" fill-opacity=".08" stroke="#a2c4be" stroke-width="2.5" stroke-dasharray="10 7"/>
      <path d="M423 386h18m-9-9v18" stroke="#bce3d9" stroke-width="3.5" stroke-linecap="round"/>
      <text x="457" y="393" fill="#def5ed" font-weight="bold" font-size="21">Drag equipment here</text>
    </g>
    <g id="devices"></g><g id="wires"></g><g id="preview" pointer-events="none"></g>
  </g>`;
}

function lamp(x, y, lit, flicker=false) {
  return `<g transform="translate(${x} ${y})" class="${lit && flicker ? "flicker" : ""}" style="animation-delay:-${(x%13)/10}s">
    ${lit ? '<circle r="11" fill="url(#glow)"/>' : ""}
    <rect x="-4" y="-2.5" width="8" height="5" rx="2" fill="${lit ? "#94ffd0" : "#292a39"}"/>
  </g>`;
}

function ethernetSocket(port, link, tagColor = "#fff0cd") {
  const socket = `<rect x="-16" y="-14" width="32" height="28" rx="3" fill="#bbb5af" stroke="#282637" stroke-width="2"/>
    <path d="M-13-11h26V6H7v5H-7V6h-6z" fill="#151625"/>
    ${repeat(8, i => `<rect x="${-11 + i * 3}" y="-10" width="1.8" height="6" fill="#ffbe65"/>`)}`;

  if (port.kind === "patch") {
    const labelY = port.side === "front" ? 16 : -32;
    return socket + `<rect x="-16" y="${labelY}" width="32" height="16" rx="3" fill="${tagColor}"/>
      <text y="${labelY + 13}" text-anchor="middle" fill="#3b3442" font-size="14">${port.number}</text>`;
  }
  return socket + lamp(-9, -19, link, true) + lamp(9, -19, link);
}

function wallOutletArt(port) {
  return `<g data-port="${port.key}" transform="translate(${port.x} ${port.y})" stroke-linejoin="round">
    <rect x="-32" y="-40" width="66" height="94" rx="10" fill="#b16c52" opacity=".52"/>
    <rect x="-32" y="-47" width="64" height="94" rx="9" fill="#e3b47d" stroke="#714236" stroke-width="4"/>
    <rect x="-29" y="-44" width="58" height="86" rx="7" fill="#ffebbc"/>
    <path d="M-23-38h46" stroke="#fff7db" stroke-width="4" stroke-linecap="round"/>
    ${[-33, 33].map(y => `<circle cy="${y}" r="4" fill="#dca877"/>
      <path d="M-2 ${y}h4" stroke="#844939" stroke-width="2"/>`).join("")}
    <circle r="24" fill="#fff6d9" stroke="#aa7050" stroke-width="3"/>
    <path d="M-9-13v14M9-11V1" stroke="#543338" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M-5 15v-4a5 5 0 0 1 10 0v4z" fill="#543338"/>
    <rect class="ring" x="-32" y="-47" width="64" height="94" rx="9" fill="transparent"/>
  </g>`;
}

function pduRearFace() {
  return `<path d="M713-24v48" stroke="#343345" stroke-width="3"/>
    <rect x="723" y="-22" width="127" height="44" rx="6" fill="#393849"/>
    <text x="755" y="5" text-anchor="middle" font-size="15" fill="#ffe29a">AC IN</text>`;
}

function powerSocket(port, powered) {
  const contact = port.kind === "inlet" ? "#d3c7ae" : "#3f414c";
  return `<rect x="-24" y="-18" width="48" height="36" fill="#242432" stroke="#888594" stroke-width="2"/>
    <path d="M-19-5l8-8h22l8 8v18h-38z" fill="#121320" stroke="#484657" stroke-width="3"/>
    ${[-11, 0, 11].map(x => `<rect x="${x - 2}" y="${x ? -2 : -10}" width="4" height="10" fill="${contact}"/>`).join("")}
    ${lamp(-33, 0, powered)}`;
}

function portArt(port, lit, tagColor) {
  const network = port.type === "ethernet";
  const ring = network ? 'x="-19" y="-17" width="38" height="36"' : 'x="-28" y="-22" width="56" height="44"';
  return `<g transform="translate(${port.x} ${port.y})" data-port="${port.key}">
    ${network ? ethernetSocket(port, lit, tagColor) : powerSocket(port, lit)}
    <rect class="ring" ${ring} rx="5" fill="transparent"/>
    <rect x="-20" y="${-27 - port.y}" width="40" height="54" fill="transparent"/>
  </g>`;
}

function panelFace(side) {
  const front = side === "front";
  const x = front ? 313 : 303;
  const labelX = front ? 273 : 827;
  const ventX = front ? 813 : 259;
  return `<rect x="${x}" y="-27" width="484" height="54" rx="7" fill="#282939"/>
    <text x="${labelX}" y="5" font-size="14" text-anchor="middle" fill="#ffe9b4">PATCH</text>
    <path d="M${ventX}-7h28m-28 7h28m-28 7h28" stroke="#99c7be" stroke-width="3" stroke-linecap="round"/>`;
}

function deviceFace(id, side, lit, boot) {
  const {type,name} = Lab.devices[id];
  if (type === "panel") return panelFace(side);
  if (side === "rear") {
    if (type === "pdu") return pduRearFace();
    return `<rect x="352" y="-21" width="224" height="42" rx="5" fill="url(#vents)"/>
      <rect x="592" y="-20" width="48" height="40" rx="5" fill="#343545"/>
      ${[-10,6].map(y=>`<rect x="600" y="${y-3}" width="32" height="9" fill="#191724" stroke="#a7a7af" stroke-width="2"/>`).join("")}
      ${type === "switch" ? '<rect x="663" y="-19" width="80" height="38" fill="url(#vents)"/>' : ""}
      <text x="800" y="5" font-size="16" text-anchor="middle">${name}</text>`;
  }
  const button = `<g data-button="${id}" class="${boot?"boot":""}" transform="translate(816 0)">
    <circle r="21" fill="#343346" stroke="#282632" stroke-width="3"/>
    <circle r="17" fill="${lit?"url(#glow)":"#474759"}"/>
    <path class="led" d="M0-11V0M-6-7a10 10 0 1 0 12 0" fill="none" stroke="${lit?boot?"#ffc85c":"#8ffbc2":"#e5dcd7"}" stroke-width="3.5" stroke-linecap="round"/>
    <circle r="25" class="ring" fill="transparent"/>
  </g>`;
  if (type === "switch") return button + `<path d="M261 1h39m-8-7 8 7-8 7m-23-14-8 7 8 7" stroke="#dadce2" stroke-width="3" fill="none"/>`;
  if (type === "pdu") return button + `<path d="M288-19 265 2h14l-4 17 21-25h-13z" fill="#ffc55d"/>
    <text x="316" y="7" font-size="20">PDU</text>
    <rect x="397" y="-20" width="285" height="40" fill="url(#vents)"/>
    <text x="739" y="5" text-anchor="middle" font-size="15">${lit?"ON":"OFF"}</text>`;
  return button + repeat(4,i=>`<g transform="translate(${255+i*102} 0)">
    <rect y="-22" width="96" height="44" rx="6" fill="url(#drive)" stroke="#252635" stroke-width="4"/>
    ${repeat(7,j=>`<rect x="${9+j*9}" y="-13" width="5" height="26" fill="#292938" rx="2"/>`)}
    ${lamp(81,-7,lit)}${lamp(81,7,lit && !boot,true)}
  </g>`) + `<rect x="674" y="-20" width="100" height="40" rx="6" fill="#333546"/>
    <text x="724" y="5" text-anchor="middle" font-size="16">${name}</text>`;
}

function deviceArt(id, i, side, lit, boot, ports) {
  return `<g transform="translate(0 ${unitY(i)})" data-device="${id}" fill="#ece7de" font-weight="bold">
    <rect class="face" x="212" y="-30" width="676" height="60" rx="6" fill="${id==="pdu"?"#454554":"url(#steel)"}" stroke="#212032" stroke-width="3"/>
    <path d="M220-26h660" stroke="#aaaab5" stroke-width="2.5" opacity=".65"/>
    <path d="M241-25v51m618-51v51" stroke="#353548" stroke-width="3"/>
    ${[225,875].map(x=>screw(x,-15)+screw(x,15)).join("")}
    ${deviceFace(id,side,lit,boot)}
    ${ports}
  </g>`;
}

function panelThumbnail() {
  const sockets = repeat(12, i => `<g transform="translate(${14 + i * 9.3} 31)">
    <rect width="7.5" height="11" rx="1" fill="#202132" stroke="#c0c2c4" stroke-width="1"/>
    <rect y="13" width="7.5" height="4" rx="1" fill="#ffe5a3" stroke="none"/>
  </g>`);

  return `<svg class="art" viewBox="0 0 138 68" stroke="#342c3d" stroke-width="2.6" aria-hidden="true">
    <ellipse cx="68" cy="54" rx="65" ry="7" fill="#d99752" opacity=".22" stroke="none"/>
    <path d="M4 27 15 16h110l9 11v25H4z" fill="#9999aa"/>
    <path d="M15 21h108" stroke="#c4c2c7"/>
    <rect x="3" y="26" width="132" height="28" rx="3" fill="#505064"/>
    <path d="M8 34v12m122-12v12" stroke="#222136"/>
    ${sockets}
  </svg>`;
}

function thumbnail(type) {
  if (type === "panel") return panelThumbnail();
  const pdu = type === "pdu", sw = type === "switch";
  return `<svg class="art" viewBox="0 0 138 68" fill="none" stroke="#342c3d" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true">
    <ellipse cx="68" cy="54" rx="65" ry="7" fill="#d99752" opacity=".22" stroke="none"/>
    <path d="M4 31 22 10h103l9 21v20H4z" fill="${pdu?"#656372":"#9395a5"}"/>
    <path d="M10 29 25 14h96" stroke="#c4c2c7"/>
    <path d="M27 19h22m-26 5h23m40-5h24m-27 5h30" stroke="#545369" stroke-width="2"/>
    <rect x="3" y="29" width="132" height="25" rx="3" fill="${pdu?"#3f3d50":"#545569"}"/>
    <path d="M6 32h126" stroke="#9898a5" stroke-width="2"/>
    <path d="M8 36v12m122-12v12" stroke="#222136"/>
    ${pdu ? `<rect x="14" y="35" width="11" height="13" rx="2" fill="#f67648"/>
      ${repeat(6,i=>`<g transform="translate(${32+i*16} 36)">
        <rect width="13" height="12" rx="2" fill="#191928" stroke="#797684" stroke-width="1"/>
        <path d="M4 5v4m5-4v4" stroke="#aaa8a4" stroke-width="1.5"/></g>`)}` :
    sw ? repeat(12,i=>`<g transform="translate(${14+i*8.3} 39)" stroke="none">
      <rect y="-4" width="4" height="2" fill="${i%3 ? "#75edb3":"#ffbe69"}"/>
      <rect width="7" height="9" fill="#1d1d2c" stroke="#b1acb1" stroke-width="1"/>
      <rect x="2" y="1" width="3" height="2" fill="#ffb960"/></g>`) :
    repeat(4,i=>`<g transform="translate(${14+i*25} 35)">
      <rect width="23" height="14" rx="2" fill="#313347" stroke-width="1.6"/>
      <path d="M4 3v8m4-8v8m4-8v8" stroke="#161728" stroke-width="2"/>
      <circle cx="18" cy="5" r="1.7" fill="#8dffbd" stroke="none"/>
      <circle cx="18" cy="10" r="1.7" fill="#ffba5f" stroke="none"/></g>`)}
    ${pdu?"":'<circle cx="120" cy="42" r="4" fill="#76fbd5" stroke-width="2"/>'}
  </svg>`;
}

function cableThumbnail(isPower, color) {
  const cable = isPower ? "#454353" : color;
  const path = "M25 42C1 19 52 2 77 22S72 65 41 58 10 22 40 16 93 21 92 37 70 60 49 52 37 21 64 28Q76 31 76 41Q76 58 104 51";
  return `<svg class="art" viewBox="0 0 138 76" stroke="#382d3c" stroke-width="2.6" fill="none" stroke-linejoin="round" aria-hidden="true">
    <ellipse cx="66" cy="64" rx="55" ry="6" fill="#d99752" opacity=".2" stroke="none"/>
    <path d="${path}" stroke-width="10" />
    <path d="${path}" stroke-width="5.6" stroke="${cable}"/>
    <path d="M22 34Q17 18 45 15m-2 29q-6-20 17-18" stroke="white" opacity=".48" stroke-linecap="round"/>
    ${[0,1].map(i => `<g transform="translate(${i? "99 52) rotate(-22":"26 40) rotate(125"})">
      <rect x="-4" y="-7" width="17" height="14" rx="3" fill="${cable}"/>
      <path d="M0-4v8m5-8v8" stroke-width="1.6"/>
      ${isPower ? (i ? '<path d="M10-9h11q4 0 4 4V5q0 4-4 4H10z" fill="#484657"/><path d="M25-5h8m-8 10h8" stroke-width="3"/>' :
        '<rect x="8" y="-10" width="17" height="20" rx="3" fill="#484657"/>') :
      '<path d="M10-9h17V9H10z" fill="#dbf1ee"/><path d="M19-5h7m-7 5h7m-7 5h7" stroke="#d89732" stroke-width="3"/><path d="M6-12h14v3" stroke-linecap="round"/>'}
    </g>`).join("")}
  </svg>`;
}
