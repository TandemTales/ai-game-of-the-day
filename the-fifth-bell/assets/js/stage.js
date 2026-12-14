(function (B) {
  'use strict';
  const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const gold = '#f4cb7c';
  const star = (x,y,r) => '<path fill="#ffd995" transform="translate('+x+' '+y+') scale('+r+')" d="M0-1 Q.08-.08 1 0 Q.08.08 0 1 Q-.08.08-1 0 Q-.08-.08 0-1"/>';
  function definitions() {
    return `<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#08132c"/><stop offset=".5" stop-color="#19526a"/><stop offset="1" stop-color="#db9162"/></linearGradient>
    <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#52202b"/><stop offset=".58" stop-color="#c67341"/><stop offset="1" stop-color="#502230"/></linearGradient>
    <linearGradient id="velvet"><stop stop-color="#330e24"/><stop offset=".38" stop-color="#9e1c35"/><stop offset=".62" stop-color="#d33e40"/><stop offset=".85" stop-color="#82142e"/><stop offset="1" stop-color="#480c25"/></linearGradient>
    <linearGradient id="valance" x2="0" y2="1"><stop stop-color="#400a21"/><stop offset=".7" stop-color="#a62635"/><stop offset="1" stop-color="#540d25"/></linearGradient>
    <linearGradient id="bronze" x2=".1" y2="1"><stop stop-color="#80432e"/><stop offset=".45" stop-color="#ffe292"/><stop offset="1" stop-color="#a45835"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#fff3b2" stop-opacity=".86"/><stop offset="1" stop-color="#ffd478" stop-opacity="0"/></radialGradient>
    <pattern id="leaf" width="26" height="33" patternUnits="userSpaceOnUse"><path d="M4 11Q6 1 17 1Q13 11 4 11M21 28Q10 28 9 17Q20 18 21 28" fill="#80af83" opacity=".45"/></pattern>
    <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5M0 3h2" stroke="#ffe3b0" stroke-opacity=".055"/></pattern>
    </defs>`;
  }
  function town() {
    return `<path fill="url(#sky)" d="M0 0H900V390H0Z"/>
      ${repeat(65,i=>star(120+(i*137)%660,50+(i*i*23)%196,i%7===0?7:2.4))}
      <circle cx="661" cy="149" r="108" fill="url(#light)" opacity=".65"/>
      <path fill="#fff0b2" d="M676 99a52 52 0 1 0 33 71a46 46 0 0 1-33-71"/>
      <path fill="#407683" d="M0 296Q130 213 260 253T499 247T800 238L900 350H0"/>
      <path fill="#2c5667" d="M0 285Q110 242 200 295T470 280T740 260L900 300V366H0"/>
      ${repeat(21,i=>`<g transform="translate(${80+i*37} ${288+(i*83)%42})"><path fill="${i%2?'#193046':'#14293b'}" d="M0 70V0L22 ${i%6?-24:-77} L42 0V70"/><path d="M8 9h7v11H8zM26 9h6v11h-6z" fill="#f6be71"/></g>`)}
      <path fill="#101c2c" d="M0 355Q220 317 370 356T740 344L900 350V390H0"/>
      <path fill="url(#floor)" d="M0 366H900V460H0Z"/>
      <g stroke="#2f1825" opacity=".55">${repeat(21,i=>`<path d="M${i*36+90} 366L${i*58-130} 460"/>`)}<path d="M0 389H900M0 420H900"/></g>
      ${[310,590].map(x=>`<g transform="translate(${x} 0)"><path fill="#ffeac1" opacity=".11" d="M-72 0H-20L114 393H-112Z"/><ellipse cy="393" rx="114" ry="24" fill="url(#light)" opacity=".52"/></g>`).join('')}`;
  }
  function curtains() {
    const wing = `<path fill="#340e23" d="M0 0H250Q150 241 87 298Q122 370 149 451H0"/>
      ${repeat(5,i=>`<path fill="url(#velvet)" d="M${i*46} 0H${i*46+53}Q${157+i*8} 216 ${42+i*11} 298Q${115+i*5} 396 ${45+i*25} 446L${i*24} 451Q${80+i*4} 381 ${31+i*11} 298Q${i*32} 170 ${i*46} 0"/>`)}
      <path d="M230 0Q203 207 86 292Q116 357 146 442M21 274Q55 301 94 286L96 300Q51 317 21 286Z" stroke="url(#bronze)" stroke-width="7" fill="none"/>
      <path d="M80 298l12 36 12-4-16-34Z" fill="url(#bronze)"/>
      <path d="M0 0H29V450H0Z" fill="#471a28"/><path d="M8 0V450M24 0V450" stroke="url(#bronze)" stroke-width="4"/>
      ${repeat(11,i=>star(16,30+i*38,5))}
      <path d="M-15-10H470Q366 160 210 86Q51 165-15-10" fill="url(#valance)" stroke="url(#bronze)" stroke-width="6"/>
      ${repeat(4,i=>`<path d="M0 ${i*10-30} Q86 ${117+i*17} 210 ${53+i*11} Q341 ${114+i*13} 450 ${i*10-15}" fill="none" stroke="#4a0924" stroke-width="9" opacity=".5"/>`)}
      <path d="M203 72h14l8 57-15-7-15 7Z" fill="url(#bronze)"/><circle cx="210" cy="79" r="10" fill="${gold}"/>`;
    return `${wing}<g transform="translate(900 0) scale(-1 1)">${wing}</g>
      <path fill="#31152a" stroke="url(#bronze)" stroke-width="6" d="M385-5H515L493 53L450 85L407 53Z"/>
      <path d="M425 47q11-5 11-19a14 14 0 0 1 28 0q0 14 11 19Z" fill="url(#bronze)"/><circle cx="450" cy="54" r="5" fill="${gold}"/>
      <path d="M0 446H900V500H0Z" fill="#311526"/><path d="M0 447H900M0 490H900" stroke="url(#bronze)" stroke-width="5"/>
      ${repeat(14,i=>`<g transform="translate(${34+i*64} 463)"><circle r="29" fill="url(#light)" opacity=".5"/><circle r="7" fill="#fff2b7"/><path d="M-13 10a13 13 0 0 1 26 0Z" fill="url(#bronze)"/></g>`)}
      <path fill="url(#grain)" d="M0 0H900V500H0Z" pointer-events="none"/>`;
  }
  function player(p, tracing) {
    const coat = p.blue ? '#199cf1' : '#f19532';
    return `<g opacity="${tracing && !p.visible ? .75 : 1}" transform="translate(${p.x} 389) scale(${p.id?-1:1} 1)">
    <ellipse rx="41" ry="7" fill="#1c1325" opacity=".5"/>
    <path d="M-18-57L-26-5H-9M15-57L20-5H34" fill="none" stroke="#13192b" stroke-width="11"/>
    <g transform="rotate(${p.bow?22:0} 0 -54)" stroke="#271931" stroke-linejoin="round" stroke-width="3">
    <path d="M-12-115q-25-3-26-22q-12-29 18-32q25-9 34 14l-5 35Z" fill="#301d32"/>
    <path fill="#ffcb8d" d="M-15-149q15 5 30-10l3 18 9 10-9 2-3 12H6v16h-17v-26q-16-16-4-22"/>
    <circle cx="12" cy="-139" r="2" fill="#1b192b"/>
    ${p.id ? '<path d="M-43-156l64-6-15-6-4-23-35 5 6 24Z" fill="#13243a"/><path d="M-28-168l32-5" stroke="#e9ad52" stroke-width="6"/>' : '<path d="M-26-165q-14-32 12-28q24 4 9 27" fill="#45263c"/><path d="M-32-165q14-9 31-3" stroke="#f2ce75" stroke-width="5"/>'}
    <path fill="${coat}" d="M-20-114L9-109L18-76L${p.id?25:42}-34Q0-21-43-38L-20-82Z"/>
    <path d="M-18-112L5-87L9-109M-40-44Q0-31 ${p.id?23:39}-41" fill="none" stroke="#ffdf96" stroke-width="5"/>
    <path d="M-17-99L-32-74L5-62" fill="none" stroke="#20203b" stroke-width="17"/><path d="M-17-99L-32-74L5-62" fill="none" stroke="${coat}" stroke-width="11"/>
    <circle cx="-18" cy="-101" r="5" fill="#ffe39a"/><circle cx="8" cy="-62" r="7" fill="#ffd591"/>
    ${p.blue?'<path fill="#e7f5ff" stroke="none" d="M2-82l5 7-5 7-5-7Z"/>':''}
    </g></g>`;
  }
  function flat(x) {
    return `<g transform="translate(${x} 0)">
      <path stroke="#22192d" stroke-width="2" d="M-60 0V194M60 0V194"/>
      <ellipse cy="409" rx="106" ry="10" fill="#321a29" opacity=".58"/>
      <path d="M-76 403V208Q-107 174-67 158Q-70 123-30 132Q0 83 30 132Q74 117 65 158Q108 178 76 208V403Z" fill="#122e37" stroke="#dcaa5c" stroke-width="4"/>
      <path d="M-69 397V211Q-93 170-59 166Q-64 139-24 142Q0 101 24 142Q65 136 57 166Q91 176 69 211V397Z" fill="url(#leaf)"/>
      <path d="M-56 400Q-7 367-10 315L-60 254L-13 289L-30 190L-5 238L19 152L10 262L54 210L12 293Q6 371 59 400Z" fill="#aa6137" stroke="#edbc68" stroke-width="3"/>
      <path d="M-53 398q30-29 42-54M41 396Q2 344 1 304" stroke="#5f392e" stroke-width="5" fill="none"/>
      ${repeat(9,i=>`<circle cx="${((i*47)%119)-59}" cy="${170+(i*81)%154}" r="5" fill="#f2bd57"/>`)}
      <path d="M-86 399H86V411H-86Z" fill="url(#bronze)"/>
    </g>`;
  }
  const set = definitions() + town(), front = curtains();
  B.stage = f => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 500" aria-hidden="true">
    ${set}${f.people.filter(p=>p.visible).map(p=>player(p,false)).join('')}
    ${flat(f.tree)}
    ${f.tracing?f.people.filter(p=>!p.visible).map(p=>player(p,true)).join(''):''}
    ${front}</svg>`;
})(window.Bell);
