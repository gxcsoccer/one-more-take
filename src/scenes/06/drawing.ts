// One sheet, two views of the same stage. Broken lines connect the
// mechanisms. The player supplies every thermal cue and its order.
export const planDrawing = `<svg viewBox="0 0 1000 482" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.4" stroke="#f4e6c0" aria-hidden="true">
  <defs>
    <pattern id="hat-hatch" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(30)"><path stroke-width="1.5" opacity=".63" d="M3 0v10"/></pattern>
    <path id="hat-star" d="M0-14 4-4 15-4 6 3 9 14 0 8-9 14-6 3-15-4-4-4Z" fill="#ffcf65" stroke-width="1"/>
    <path id="hat-ripple" d="M0 0q9 8 18 0t18 0 18 0 18 0 18 0 18 0 18 0"/>
    <g id="hat-diamond"><path d="M0-12Q1 0 9 0Q0 1 0 12Q-1 0-9 0Q0-1 0-12" fill="#f8edc1" stroke-width="1"/></g>
  </defs>
  <path opacity=".55" stroke-width="2" stroke="#96cabb" stroke-dasharray="5 8" d="M22 243H978M641 19V464"/>
  <path stroke="#ffdb92" stroke-width="5" d="M22 140H63L46 124M63 140L46 156M85 374H29L46 358M29 374L46 390"/>
  <g transform="translate(92 1) scale(.55 .49)">
  <g stroke="#98ccc8" opacity=".5" stroke-width="1.6">
    <path d="M23 322H973M35 329H966M79 61V313M233 64V310M481 65V313M704 84V326M884 115V340" stroke-dasharray="7 8"/>
    <path d="M35 31h26m-13-13v26m901-13h26m-13-13v26M35 443h26m-13-13v26m901-13h26m-13-13v26"/>
  </g>
  <g stroke="#ffd473" stroke-width="6" stroke-dasharray="3 7"><path d="M108 293v64q0 16 16 16h700q16 0 16-16V248"/></g>
  <path stroke="#ff8372" stroke-width="4" d="M300 74h33q15 0 15 14v244q0 17 17 17h560q21 0 21-21V202"/>
  <g fill="#153e50">
    <path d="M44 305h236v16H44zM55 155h10v150H55zM144 155h10v150h-10zM82 291h52v14H82z"/>
    <ellipse cx="105" cy="155" rx="54" ry="16" fill="url(#hat-hatch)"/>
    <path d="M51 154v8c0 21 108 21 108 0v-8" />
    <ellipse cx="105" cy="152" rx="34" ry="9"/>
    <path d="M91 109H119V219l-5 6v50H96v-50l-5-6Z" fill="#afdad5"/>
    <path d="M91 176h28M91 208h28m-26 11h24M98 263h16" stroke="#14516b"/>
    <ellipse cx="105" cy="110" rx="32" ry="30" fill="#749ea6"/>
    <path d="M86 106q4-15 21-16" stroke-width="6"/>
    <path d="M105 79V62"/><use href="#hat-star" x="105" y="50"/>
    <ellipse cx="107" cy="289" rx="26" ry="5"/>
    <path d="M71 152H33v54m94-99 31-21h18" stroke="#ffda87" stroke-width="5"/>
    <g transform="translate(56 0)">
    <path d="M219 296V119q0-13 12-13h7q12 0 12 13v177Z"/>
    <path d="M226 303V213h17v90Z" fill="#ff7463" stroke="#ff9386"/>
    <path d="M222 136h9m-9 18h14m-14 18h9m-9 18h14m-14 18h9m-9 18h14m-14 18h9m-9 18h14" stroke-width="2"/>
    <ellipse cx="234" cy="299" rx="21" ry="6"/>
    <path d="M234 53v61"/><circle cx="234" cy="124" r="7" fill="#ff7861"/>
    <path d="M192 106c19-11 4-48 42-48s23 37 42 48Z" fill="#936825" stroke="#ffda87"/>
    <path d="M201 96h66M218 74q6-8 17-8"/>
    </g>
  </g>
  <g id="hat-lift" fill="#153348">
    <path d="M355 218l16 91q107 28 217 0l15-91Z"/>
    <path fill="url(#hat-hatch)" d="M365 254q113 23 233-1l-4 21q-114 25-226 0Z"/>
    <ellipse cx="481" cy="219" rx="143" ry="22" fill="#346378"/>
    <ellipse cx="481" cy="217" rx="111" ry="12"/>
    <rect x="447" y="250" width="68" height="77" rx="7"/>
    <path stroke="#a1ebf1" stroke-width="5" d="M457 312h48l-43-12h43l-43-12h43l-43-12h43"/>
    <path d="M456 264h50m-25-1v-26"/>
    <use href="#hat-star" x="393" y="265"/><use href="#hat-star" x="566" y="265"/>
  </g>
  <g id="hat-duck" fill="#bb8533" stroke="#ffe49b">
    <path d="M431 145v-27m-16-4a9 9 0 1 1 16 4a9 9 0 1 1 16-4l-16 5Z"/>
    <path d="M474 150C362 111 371 208 472 218c74 5 100-35 61-66" fill="#e6ac45"/>
    <path d="M439 161q-47 0-19 23t54 8Q482 171 439 161Z" fill="url(#hat-hatch)"/>
    <circle cx="506" cy="116" r="52" fill="#e6ac45"/>
    <path d="M546 121q73 4 29 19q-19 5-44-5Z" fill="#ff8c4a"/>
    <circle cx="522" cy="110" r="7" fill="#153548"/>
    <path d="M550 134q-25 24-38-3q19 10 36-4q15 11 34 1q-9 26-32 6" fill="#142232" stroke-width="2"/>
    <path d="M501 165l-26-11v28l26-10 23 8v-28Z" fill="#af3332"/>
  </g>
  <g stroke="#9ce3ef">
    <path d="M625 217h163v46H625Z" fill="#1c667c"/>
    <use href="#hat-ripple" x="642" y="229"/><use href="#hat-ripple" x="642" y="246"/>
    <path d="M634 263v57h9v-57m125 0v57h10v-57"/>
    <rect x="666" y="264" width="81" height="36" rx="4" fill="#f7e6c2" stroke="#f8d883"/>
    <text x="707" y="291" font-size="26" font-weight="800" text-anchor="middle" stroke="none" fill="#17354a">20°C</text>
  </g>
  <g fill="#6c3040">
    <rect x="793" y="205" width="165" height="116" rx="7"/>
    <path d="M794 235h163m-150 0v86m136-86v86"/>
    <rect x="815" y="223" width="45" height="34" rx="5" fill="#d39b58"/>
    <path d="M826 222v-7q11-21 23 0v7M838 237v8" stroke-width="6"/>
    <path stroke-width="21" d="M803 181h147"/><path stroke-width="17" stroke-dasharray="14 14" d="M803 181h147" stroke="#f7635a"/>
    <circle cx="947" cy="181" r="13" fill="#f67252"/>
    <circle cx="886" cy="273" r="31"/><use href="#hat-star" transform="translate(886 273) scale(1.42)"/>
  </g>
  <g><use href="#hat-diamond" x="379" y="72"/><use href="#hat-diamond" x="626" y="103"/><use href="#hat-diamond" x="864" y="68"/><use href="#hat-diamond" x="925" y="136"/></g>
  </g>
  <g transform="translate(93 251) scale(.54 .49)" stroke-width="4.2">
    <path d="M42 319H973M102 70H928" stroke="#b6ebdf" opacity=".4" stroke-dasharray="6 9"/>
    <path d="M103 144V67Q103 37 138 37H656V250" stroke="#ffcf75" stroke-width="7" stroke-dasharray="4 9"/>
    <path d="M813 275V342H237V247" stroke="#95dfed" stroke-width="6"/>
    <g fill="#17455a">
      <path d="M53 176h12v139H53zM143 176h12v139h-12zM40 305h129v14H40z"/>
      <ellipse cx="105" cy="163" rx="60" ry="22" fill="url(#hat-hatch)"/>
      <ellipse cx="105" cy="163" rx="33" ry="11"/>
      <path d="M53 181c0 17 104 17 104 0m0 12c0 17-104 17-104 0" stroke="#ff9562" stroke-width="7"/>
      <path d="M224 309V185q0-25-28-51h86q-27 25-27 51v124Z"/>
      <circle cx="239" cy="242" r="29" fill="#922135"/>
      <circle cx="239" cy="235" r="6"/><path d="M239 241v17" stroke-width="7"/>
    </g>
    <use href="#hat-lift" transform="translate(-58 -8)"/>
    <use href="#hat-duck" transform="translate(1326 15) scale(-.81 .81)"/>
    <g fill="#653549"><path d="M808 209h148v106H808Z"/><use href="#hat-star" x="882" y="261" transform="translate(-529 -157) scale(1.6)"/></g>
    <g fill="#388299" stroke="#baf4f1">
      <rect x="575" y="77" width="110" height="138" rx="14"/><path d="M581 127l41-46m22 128l35-38"/>
      <path d="M694 207h108v62H694Z" fill="url(#hat-hatch)"/><path d="M710 269v46m78-46v46"/>
      <path d="M577 296v-44h35m66 44v-44h-32" stroke-width="11"/>
    </g>
    <g stroke="#ffdf8d" stroke-width="10"><circle cx="630" cy="125" r="24"/><path d="M630 149v49h20m-17-19h13"/></g>
    <text x="750" y="303" font-size="30" font-weight="800" stroke="none" fill="#a4edff" text-anchor="middle">0°C</text>
  </g>
</svg>`;

export const powerIcon = (warm: boolean) =>
  `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="4" aria-hidden="true">${
    warm
      ? '<circle cx="32" cy="32" r="12" fill="currentColor"/><path d="M32 4v7m0 42v7M4 32h7m42 0h7M13 13l5 5m28 28 5 5M13 51l5-5m28-28 5-5"/>'
      : [0, 60, 120, 180, 240, 300]
          .map((a) => `<path transform="rotate(${a} 32 32)" d="M32 32V4m-7 5 7 7 7-7"/>`)
          .join('')
  }</svg>`;

export const clapper = `<svg viewBox="0 0 132 116" stroke="#ffe6a5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<rect x="6" y="44" width="120" height="67" rx="5" fill="#222b31"/>
<path d="M6 61V44h120v17Z" fill="#eee6d0"/><path d="M6 61l12-17h12L18 61m12 0 12-17h12L42 61m12 0 12-17h12L66 61m12 0 12-17h12L90 61m12 0 12-17h12l-12 17" stroke="none" fill="#142332"/>
<g transform="rotate(-18 7 44)"><path fill="#fff4cb" d="M6 44V27h120v17Z"/><path stroke="none" fill="#142332" d="M6 27l12 17h12L18 27m12 0 12 17h12L42 27m12 0 12 17h12L66 27m12 0 12 17h12L90 27m12 0 12 17h12l-12-17"/></g><circle cx="14" cy="43" r="4.5" fill="#966333"/>
<path d="M56 74v26l23-13Z" fill="#ffc566"/></svg>`;
