// World coordinates use a 900 unit high room with the rack centered at x = 550.
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const shade = (id, top, bottom) => `<linearGradient id="${id}" x2="0" y2="1">
  <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

function roomArt() {
  return `<defs>
    ${shade("wall", "#ffe5b8", "#ffc88f")}
    ${shade("under", "#bd725e", "#ffce98")}
    ${shade("wood", "#e99b5e", "#d57a49")}
    ${shade("floor", "#cf7952", "#f3b677")}
    ${shade("sky", "#8062a3", "#ff9e8c")}
    ${shade("rug", "#cb6050", "#ee9061")}
    ${shade("leaf", "#96c35f", "#419574")}
    ${shade("fur", "#ffb54e", "#f58945")}
    <pattern id="boards" width="650" height="152" patternUnits="userSpaceOnUse" y="748">
      <path d="M0 0h650M0 76h650M0 152h650M180 0l-28 76m374 0 34 76" stroke="#a96044" stroke-width="3" opacity=".55"/>
      <path d="M0 4h650M0 80h650" stroke="#ffce89" stroke-width="3" opacity=".75"/>
      <path d="M80 30q220 -12 253 4t158 -4m20 23h59M12 126q67 -11 99 0t170 0m-230-25h71m305 13h79M206 54h97" fill="none" stroke="#aa553e" stroke-width="3" opacity=".28" stroke-linecap="round"/>
      <ellipse cx="97" cy="132" rx="18" ry="4" fill="#af5c41" opacity=".45"/>
    </pattern>
    <pattern id="grain" width="780" height="52" patternUnits="userSpaceOnUse" y="190">
      <path d="M12 19Q140 15 192 23T401 20M444 24Q646 11 725 20m-266 12q68-10 126 0t152-1M82 38h90m308-22h68M260 31h63" stroke="#a74934" stroke-width="3" opacity=".38" fill="none" stroke-linecap="round"/>
      <ellipse cx="615" cy="30" rx="25" ry="5" fill="#b55539" opacity=".55"/>
    </pattern>
    <g id="leg">
      <rect width="61" height="543" y="219" rx="9" fill="#904441" stroke="#703c39" stroke-width="5"/>
      <rect width="45" height="532" y="222" rx="5" fill="url(#wood)"/>
      <path d="M11 305v190q-5 30 0 80t-1 138m22-88v91M28 536v-74q9-27 0-89" stroke="#ad573e" stroke-width="3" opacity=".58" fill="none"/>
      <path d="M3 223h55v86L3 290" fill="#5b2b35" opacity=".28"/>
      <circle cx="22" cy="258" r="7" fill="#84483d"/><path d="m19 261 6-6" stroke="#d99052" stroke-width="3"/>
    </g>
    <g id="sprig" stroke="#365945" stroke-width="3.5" stroke-linejoin="round">
      <path d="M0 0Q-30-29-3-68Q27-25 0 0Z" fill="url(#leaf)"/>
      <path d="M0 5 0-41" fill="none" stroke="#46815a" stroke-width="3"/>
    </g>
  </defs>
  <g id="background" stroke-linejoin="round" stroke-linecap="round">
    <rect x="-2400" y="-2400" width="6000" height="2800" fill="url(#wall)"/>
    <path d="M-1200 195 200-760h470L-500 195zm1030 0 1300-960h134L-41 195zm180 0 1300-960h270L290 195Z" fill="#fff6ce" opacity=".45"/>
    <rect x="-2400" y="218" width="6000" height="530" fill="url(#under)"/>
    <path d="m-590 694 948-465h209l-804 465zm465 0 761-465h141L32 694Z" fill="#fff4b8" opacity=".18"/>
    <rect x="-2400" y="685" width="6000" height="67" fill="#b9654b"/>
    <rect x="-2400" y="683" width="6000" height="11" fill="#ffe1a0"/>
    <rect x="-2400" y="696" width="6000" height="40" fill="#e59160"/>
    <rect x="-2400" y="748" width="6000" height="2500" fill="url(#floor)"/>
    <rect x="-2400" y="748" width="6000" height="2500" fill="url(#boards)"/>
    <path d="M280 229C280 360 113 377 113 564S243 712 350 683M695 210C694 305 953 211 953 439Q953 575 834 586" fill="none" stroke="#6d4142" stroke-width="10"/>
    <path d="M-1200 239H2500v32H-1200z" fill="#7c3634" opacity=".23"/>
    <g id="legs">
      <use href="#leg" x="32"/><use href="#leg" transform="translate(1068) scale(-1 1)"/>
    </g>
    <rect x="-2400" y="203" width="6000" height="43" fill="#9c4e39" stroke="#733937" stroke-width="4"/>
    <rect x="-2400" y="188" width="6000" height="45" fill="url(#wood)" stroke="#723c39" stroke-width="4"/>
    <rect x="-2400" y="190" width="6000" height="41" fill="url(#grain)"/>
    <path d="M-2200 194H2500" stroke="#ffc480" stroke-width="7"/>
    <path d="M-2200 227H2500" stroke="#c26740" stroke-width="6"/>
    ${desktopArt()}
    <ellipse cx="550" cy="804" rx="499" ry="77" fill="#9d503c" opacity=".52"/>
    <ellipse cx="550" cy="797" rx="500" ry="76" fill="url(#rug)" stroke="#a94b41" stroke-width="4"/>
    <ellipse cx="550" cy="795" rx="470" ry="62" fill="none" stroke="#ffb870" stroke-width="4" stroke-dasharray="11 11"/>
    <ellipse cx="550" cy="791" rx="448" ry="54" fill="#ce644e" stroke="#ef9b63" stroke-width="4"/>
    <ellipse cx="550" cy="785" rx="421" ry="40" fill="#713338" opacity=".55"/>
  </g>
  ${catArt()}`;
}

function desktopArt() {
  return `<g stroke="#503340" stroke-width="4">
    <path d="M519 127h62l4 54h-70z" fill="#655462"/>
    <path d="M519 143h62v20l-62-4" stroke="none" fill="#403443"/>
    <rect x="464" y="175" width="172" height="13" rx="6" fill="#786877"/>
    <rect x="387" y="12" width="326" height="142" rx="13" fill="#514252"/>
    <path d="M397 21h299" stroke="#857079" stroke-width="3"/>
    <rect x="398" y="23" width="304" height="113" rx="5" fill="url(#sky)"/>
    <g stroke="none">
      <circle fill="#ffe5a0" cx="560" cy="89" r="34"/>
      <path d="M399 95l42-24 38 18 23-12 48 31 93-45 58 38v34H399" fill="#c06f85"/>
      <path d="M399 81q14-14 34 0t105 42Q662 72 701 88v47H399" fill="#85547c"/>
      <path d="M399 106q80-25 190 23l112-30v35H399" fill="#604675"/>
      <path d="M400 133v-16q47-20 105 17m65 0q58-14 130-33v33" fill="#42395e"/>
      ${[402,420,431,449,469,481,638,653,664,671,685,696].map((x,i)=>`<path transform="translate(${x} ${126-i%4*3}) scale(${.5+(i*7%5)/6})" d="M-14 0-6-12h-5l7-10h-4L0-38 8-22H4l7 10H6L14 0" fill="#41375b"/>`).join("")}
      <circle cx="689" cy="145" r="3" fill="#83f1b9"/>
      <path d="M449 50h37m-15-6h28m109 9h37m-17 6h32M514 81h28m28 10h34" stroke="#ffd3b4" stroke-width="4" opacity=".68"/>
      <path d="M424 47h10m-5-5v10m167-16h6m-3-3v6m74 21h8m-4-4v8" stroke="#fff3ba" stroke-width="2.5"/>
    </g>
  </g>
  <g transform="translate(85 188)" stroke="#673e38" stroke-width="4">
    <rect width="152" height="22" y="-22" rx="5" fill="#47968b"/>
    <path d="M9-16h142v10H9" fill="#ffdc9d" stroke-width="2"/>
    <rect width="139" height="21" x="5" y="-43" rx="5" fill="#e2805d"/>
    <path d="M15-37h129v9H15" fill="#ffecb4" stroke-width="2"/>
    <path d="M105-33v18l6-5 6 5v-18" stroke-width="2.5" fill="#f2b849"/>
    <rect width="128" height="19" x="-4" y="-62" rx="5" fill="#70759b"/>
    <path d="M5-57h118v9H5" fill="#ffe7a7" stroke-width="2"/>
  </g>
  <g transform="translate(257 113)" stroke="#50363c" stroke-width="4">
    <path d="M77 15C129 8 116 66 74 60V48C100 47 105 21 77 28Z" fill="#5cb2a6"/>
    <rect width="84" height="74" rx="19" fill="#56ab9f"/>
    <path d="M5 38Q11 73 78 53Q75 72 64 72H22Q5 72 5 57Z" fill="#29877f" stroke="none"/>
    <rect width="84" height="13" rx="6" fill="#8bd2b6"/>
    <path d="M42 33C27 16 16 42 42 54C68 42 57 16 42 33" fill="#fff0bf" stroke="none"/>
    <path d="M10 22v12" stroke="#ade1c3"/>
    <g stroke="#fff8df" stroke-width="5.5" fill="none">
      <path class="steam" d="M29-8q-10-9 0-20t0-19"/>
      <path class="steam" style="animation-delay:-2s" d="M53-11q10-9 0-21"/>
    </g>
  </g>
  <g transform="translate(852 141)">
    <path d="M-109 36h58m-75 8h52" stroke="#ba7349" stroke-width="5"/>
    <g stroke="#395e49" stroke-width="5" fill="none">
      <path d="M18 10Q100-43 134 38Q152 95 196 74Q220 66 202 113T210 163"/>
      <path d="M35 19Q92-15 110 45Q124 82 105 107"/>
    </g>
    ${[[0,0,-65,1.35],[0,0,-21,1.51],[9,1,14,1.28],[13,7,51,1.5],[-7,1,-40,1.12],[-10,8,-86,.92],[18,12,80,1],[88,11,48,.68],[123,32,119,.62],[136,43,60,.55],[156,74,151,.55],[183,78,31,.57],[207,100,135,.56],[195,134,215,.56],[205,157,145,.54],[112,75,216,.62],[106,99,164,.53]].map(([x,y,r,s])=>`<use href="#sprig" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`).join("")}
    <g stroke="#693d36" stroke-width="4">
      <path d="M-51-10h102L42 39Q40 46 33 46h-66q-8 0-10-7z" fill="#d77153"/>
      <path d="M-37 4h59l-5 35h-48" fill="#f19064" stroke="none"/>
      <path d="M-45 7h89" stroke="#ad4f42" stroke-width="9"/>
      <rect x="-58" y="-22" width="116" height="25" rx="7" fill="#fa9662"/>
      <path d="M-47-15h79" stroke="#ffbc7a"/>
      <path d="M-40 23h78" stroke="#ffd295" stroke-width="6" stroke-dasharray="4 10"/>
    </g>
  </g>`;
}

function catArt() {
  return `<g transform="translate(376 246)" stroke="#6c3934" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" data-cat="true">
    <ellipse cx="145" cy="87" rx="148" ry="7" fill="#682834" opacity=".35" stroke="none"/>
    <g class="breath">
      <path d="M80 50Q106 10 170 10C273 6 292 82 240 85H80Z" fill="url(#fur)"/>
      <path d="M112 69Q197 68 247 44Q262 84 219 84h-94" fill="#d9633a" stroke="none"/>
      <path d="M131 17q-6 4 2 24 0-17 10-26m12-3q-3 8 10 24-2-17 4-24m18 1q-3 7 12 20-5-11 2-19" fill="#d96435" stroke="#d96435" stroke-width="3"/>
    </g>
    <path d="M217 50Q207 44 199 60Q190 69 163 67C123 62 118 88 146 88H251Q286 85 274 60Q266 45 249 47" fill="#f88a41"/>
    <path d="M177 69q-12 8-4 17m26-22q-11 12-4 22m28-31q-7 16 4 26m25-31q-6 8 2 25" fill="none" stroke="#cc5432" stroke-width="9"/>
    <path d="M133 80Q136 66 161 69Q153 76 159 86H144Q135 86 133 80" fill="#ffe3a4" stroke="none"/>
    <path d="M17 48Q9 6 19 9L47 24Q62 20 80 24Q107 3 110 10Q113 18 103 47Q123 81 77 84H44Q5 83 17 48Z" fill="url(#fur)"/>
    <path d="m24 39-3-19 17 11m48 0 16-12-4 20" fill="#f38167" stroke="#c15a3e" stroke-width="2.5"/>
    <path d="M48 25q2 8 9 14l-1-15m10 0-1 16 10-15" fill="#d85f38" stroke="none"/>
    <path d="M21 67Q35 69 48 57Q61 46 74 57Q84 66 101 68Q91 83 62 82Q31 84 21 67" fill="#ffedb8" stroke="none"/>
    <path d="M29 49q8 10 16 0m31 0q9 10 16 0M54 64q4 5 7-1 4 6 8 1" stroke-width="3" fill="none"/>
    <path d="m57 58 4 4 4-4z" fill="#84443c" stroke-width="2"/>
    <path d="m26 60-21-4m21 10L5 69m89-9 21-4m-21 10 19 4" fill="none" stroke-width="2"/>
    ${[13,81].map(x=>`<g transform="translate(${x} 72)"><path d="M2 13Q-2-3 23-2Q49-1 45 14Q39 19 9 17Z" fill="#ffe9b6"/><path d="M11 11v5m8-5v6" stroke-width="2.5"/></g>`).join("")}
    <g fill="#8d4a3b" stroke="none" font-weight="bold">
      <text class="snore" x="298" y="61" font-size="24">z</text>
      <text class="snore" x="318" y="40" font-size="31" style="animation-delay:-1s">z</text>
      <text class="snore" x="345" y="16" font-size="36" style="animation-delay:-2s">Z</text>
    </g>
  </g>`;
}
