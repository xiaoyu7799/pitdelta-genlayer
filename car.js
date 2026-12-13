const wheel = (x, y, r) =>
  `<g transform="translate(${x} ${y}) scale(${r / 100})"><circle r="99" fill="url(#rubber)"/><circle r="80" fill="#111318" stroke="#ff4831" stroke-width="4"/><circle r="70" fill="#242629" stroke="#08090b" stroke-width="6"/><g class="spin">${Array.from({ length: 26 }, (_, i) => `<path transform="rotate(${(i * 360) / 26})" d="M-3 66 L-1 23 L3 23 L4 66" fill="url(#metal)"/>`).join("")}<circle r="23" fill="#070709" stroke="#84898b" stroke-width="3"/><circle r="10" fill="#fe4724"/><path stroke="#fff" stroke-width="4" d="M0 -89 A89 89 0 0 1 46 -76 M0 89 A89 89 0 0 1 -46 76"/></g></g>`;
export const car = `<svg viewBox="0 0 1120 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Open wheel racing car">
<defs>
<linearGradient id="metal" x2="0.2" y2="1"><stop stop-color="#636970"/><stop offset=".27" stop-color="white"/><stop offset=".44" stop-color="#eaecef"/><stop offset=".7" stop-color="#8d969d"/><stop offset="1" stop-color="#34383e"/></linearGradient>
<linearGradient id="paint" x2=".12" y2="1"><stop stop-color="#ffb68b"/><stop offset=".12" stop-color="#ff542b"/><stop offset=".38" stop-color="#ff3513"/><stop offset=".72" stop-color="#ca1b03"/><stop offset="1" stop-color="#65170d"/></linearGradient>
<radialGradient id="rubber"><stop offset=".63" stop-color="#040403"/><stop offset=".88" stop-color="#303033"/><stop offset="1" stop-color="#0b0c0f"/></radialGradient>
<filter id="blur"><feGaussianBlur stdDeviation="6"/></filter></defs>
<ellipse cx="555" cy="299" rx="516" ry="11" opacity=".5" filter="url(#blur)"/>
<path fill="#151517" d="M49 114L134 124 180 224 727 195 777 258 726 291 129 291 57 256 75 243Z"/>
<path fill="url(#metal)" d="M80 213Q269 179 413 78L492 76 517 149 621 157 666 144 1001 217 1055 263 991 271 695 210 656 274 211 271Z"/>
<path fill="url(#paint)" d="M182 207L412 77 475 77 493 151Q453 182 392 203L290 261 154 265Z"/>
<path d="M238 241Q358 167 496 145L567 167 532 250 381 276 200 275Z" fill="#17191a"/>
<path d="M273 237Q333 211 397 212L563 188 572 213Q471 266 330 262Z" fill="url(#paint)"/>
<path d="M451 82L476 86 486 123 454 119Z" fill="#171719"/>
<path d="M510 152L519 125Q553 95 575 132L581 157" fill="#f8ed51"/><path d="M538 129H577V141H543Z" fill="#16181d"/>
<path d="M484 127Q538 108 615 128L604 160M567 121L612 155" fill="none" stroke="#191a1d" stroke-width="10"/>
<path d="M604 160L680 148 1011 224 1079 274 969 252 741 205 647 211Z" fill="url(#paint)"/>
<path d="M644 159L873 199 692 178Z" fill="#ffe0d0"/>
<path d="M635 214L858 246 796 190M713 209L890 239M694 197L862 215" stroke="#12131a" stroke-width="7" fill="none"/>
<path d="M250 277H757L729 292H222ZM977 248L1102 229 1094 293H944Z" fill="#131519"/>
<path d="M994 250L1099 234 1095 261 969 280Z" fill="url(#paint)"/>
<path d="M26 55L139 63 112 159 43 155Z" fill="url(#paint)"/><path d="M20 49L148 55 144 67 26 62ZM41 133L127 139 111 165 59 161Z" fill="#151619"/>
<g fill="#fff" font-family="Arial,sans-serif" font-weight="1000" font-style="italic"><text x="49" y="117" font-size="46" id="carno">04</text><text x="366" y="238" font-size="31" transform="rotate(-7 366 238)">PITDELTA</text></g>
<path d="M574 173h57l-12 22h-57Z" fill="black"/><path d="M552 259l18 -37h12l-18 37zm22 0 18 -37h12l-18 37zm22 0 18 -37h12l-18 37z" fill="#f6421d"/>
${wheel(174, 205, 98)}${wheel(865, 212, 91)}</svg>`;
