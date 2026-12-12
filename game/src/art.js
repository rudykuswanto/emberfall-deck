// Emberfall Deck — original character art as inline SVG strings.
// Every fighter is drawn from simple layered shapes: a cloaked lantern-bearer
// hero and the ember-tower's guardians. No external images, ever.
'use strict';

function svgWrap(inner, viewBox) {
  return `<svg viewBox="${viewBox || '0 0 220 260'}" role="img" aria-hidden="true">${inner}</svg>`;
}
const glow = (cx, cy, r, fill, op) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${op}"/>`;
const eyes = (x1, x2, y, r, fill) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${fill}"/>`;

const ART = {
  hero: () => svgWrap(`
    ${glow(168, 150, 46, '#ffb15e', .35)}
    <path d="M110 34 Q58 60 52 130 L44 248 L176 248 L168 130 Q162 60 110 34Z" fill="#274b57"/>
    <path d="M110 34 Q58 60 52 130 L48 200 Q110 176 172 200 L168 130 Q162 60 110 34Z" fill="#2f5d6b"/>
    <path d="M110 52 Q76 70 74 112 Q76 148 110 156 Q144 148 146 112 Q144 70 110 52Z" fill="#17313a"/>
    <path d="M110 66 Q88 80 88 106 Q90 130 110 134 Q130 130 132 106 Q132 80 110 66Z" fill="#f0c49a"/>
    ${eyes(99, 121, 104, 4, '#263238')}
    <path d="M98 122 Q110 129 122 122" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 150 Q110 168 150 150 L154 176 Q110 196 66 176Z" fill="#c9561e"/>
    <rect x="100" y="176" width="20" height="34" rx="4" fill="#8a5a24"/>
    <path d="M150 138 Q176 142 172 168" stroke="#f0c49a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <rect x="156" y="164" width="26" height="36" rx="6" fill="#3a2410" stroke="#ffb15e" stroke-width="3"/>
    <path d="M169 172 Q160 186 169 196 Q178 186 169 172Z" fill="#ffcf7a"/>
    <path d="M66 146 L34 210" stroke="#d9d9d9" stroke-width="7" stroke-linecap="round"/>
    <path d="M34 210 L26 232" stroke="#ffb15e" stroke-width="9" stroke-linecap="round"/>
    <path d="M84 248 L92 214 L104 248Z M118 248 L128 214 L138 248Z" fill="#1c3944"/>`),

  imp: () => svgWrap(`
    ${glow(110, 150, 78, '#ff7a26', .28)}
    <path d="M110 66 Q52 96 48 164 Q52 232 110 240 Q168 232 172 164 Q168 96 110 66Z" fill="#8c2d12"/>
    <path d="M110 92 Q72 116 70 168 Q74 218 110 224 Q146 218 150 168 Q148 116 110 92Z" fill="#c94a16"/>
    <path d="M66 84 Q44 44 70 26 Q84 52 88 78Z M154 84 Q176 44 150 26 Q136 52 132 78Z" fill="#5c1d0a"/>
    ${eyes(90, 130, 140, 8, '#ffd98a')}
    <path d="M82 182 Q110 202 138 182 L130 198 L118 188 L108 202 L96 188 L88 198Z" fill="#fff3da"/>
    <path d="M52 170 Q18 190 30 224 M168 170 Q202 190 190 224" stroke="#8c2d12" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M86 112 Q110 96 134 112 Q124 86 110 76 Q96 86 86 112Z" fill="#ffb15e"/>`),

  husk: () => svgWrap(`
    <path d="M110 40 Q64 58 60 118 L52 248 L168 248 L160 118 Q156 58 110 40Z" fill="#4a4038"/>
    <path d="M110 62 Q82 78 80 116 Q82 146 110 150 Q138 146 140 116 Q138 78 110 62Z" fill="#2c2620"/>
    ${eyes(98, 122, 112, 5, '#ff9a3c')}
    <path d="M70 170 Q110 188 150 170 L146 208 Q110 224 74 208Z" fill="#5c5044"/>
    <path d="M60 130 L24 196 M160 130 L196 196" stroke="#4a4038" stroke-width="20" stroke-linecap="round"/>
    <path d="M92 196 Q110 182 128 196 Q120 222 110 228 Q100 222 92 196Z" fill="#ff7a26" opacity=".9"/>
    <path d="M78 84 L96 104 M142 80 L126 102" stroke="#6e6050" stroke-width="5" stroke-linecap="round"/>`),

  bat: () => svgWrap(`
    <path d="M104 118 Q40 62 8 92 Q34 108 26 138 Q52 130 58 162 Q84 142 104 150Z" fill="#3a2c4a"/>
    <path d="M116 118 Q180 62 212 92 Q186 108 194 138 Q168 130 162 162 Q136 142 116 150Z" fill="#3a2c4a"/>
    <ellipse cx="110" cy="156" rx="42" ry="56" fill="#57406e"/>
    <ellipse cx="110" cy="176" rx="26" ry="34" fill="#7a5c94"/>
    <path d="M84 108 L76 70 L100 92Z M136 108 L144 70 L120 92Z" fill="#57406e"/>
    ${eyes(96, 124, 140, 6, '#ffb15e')}
    <path d="M96 164 L104 178 L110 166 L117 178 L124 164Z" fill="#fff3da"/>
    <path d="M92 214 L86 238 M128 214 L134 238" stroke="#57406e" stroke-width="8" stroke-linecap="round"/>`),

  acolyte: () => svgWrap(`
    ${glow(110, 96, 58, '#ff9a3c', .3)}
    <path d="M110 58 Q66 82 60 150 L52 248 L168 248 L160 150 Q154 82 110 58Z" fill="#6e1f2a"/>
    <path d="M110 58 Q84 76 82 112 Q84 142 110 146 Q136 142 138 112 Q136 76 110 58Z" fill="#3a1218"/>
    ${eyes(99, 121, 110, 4.5, '#ffd98a')}
    <path d="M110 168 Q92 196 110 220 Q128 196 110 168Z" fill="#ffb15e"/>
    <path d="M110 186 Q100 202 110 214 Q120 202 110 186Z" fill="#fff3da"/>
    <path d="M62 140 L28 188 M158 140 L192 188" stroke="#6e1f2a" stroke-width="18" stroke-linecap="round"/>
    ${glow(28, 196, 17, '#ff7a26', .9)}${glow(192, 196, 17, '#ff7a26', .9)}
    <path d="M84 66 Q110 44 136 66 L128 84 Q110 70 92 84Z" fill="#c98a3d"/>`),

  golem: () => svgWrap(`
    <path d="M58 96 L162 96 L176 248 L44 248Z" fill="#5c4a3a"/>
    <path d="M58 96 L162 96 L168 170 L52 170Z" fill="#6e5844"/>
    <rect x="76" y="36" width="68" height="62" rx="12" fill="#6e5844"/>
    ${eyes(96, 124, 68, 6, '#ffb15e')}
    <path d="M92 86 L128 86" stroke="#2c1e12" stroke-width="6" stroke-linecap="round"/>
    <path d="M44 110 L10 200 Q8 228 34 230 L58 228 L62 150Z M176 110 L210 200 Q212 228 186 230 L162 228 L158 150Z" fill="#4f3d2e"/>
    <path d="M110 128 Q88 160 110 192 Q132 160 110 128Z" fill="#ff7a26"/>
    <path d="M110 150 Q100 168 110 182 Q120 168 110 150Z" fill="#ffd98a"/>
    <path d="M66 210 L96 196 M154 210 L124 196" stroke="#3a2a1c" stroke-width="6" stroke-linecap="round"/>`),

  wraith: () => svgWrap(`
    ${glow(110, 140, 84, '#8a6ec9', .26)}
    <path d="M110 34 Q56 62 54 140 L62 214 L82 190 L98 222 L112 192 L128 220 L142 190 L158 214 L166 140 Q164 62 110 34Z" fill="#4a3a66" opacity=".94"/>
    <path d="M110 58 Q78 80 78 122 Q80 154 110 158 Q140 154 142 122 Q142 80 110 58Z" fill="#241a38"/>
    ${eyes(97, 123, 116, 6, '#c9aaff')}
    <ellipse cx="110" cy="140" rx="9" ry="13" fill="#120b20"/>
    <path d="M58 140 Q22 162 34 198 M162 140 Q198 162 186 198" stroke="#4a3a66" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M86 176 Q110 162 134 176" stroke="#8a6ec9" stroke-width="5" fill="none" stroke-linecap="round"/>`),

  knight: () => svgWrap(`
    <path d="M74 108 L146 108 L158 248 L62 248Z" fill="#5a4a52"/>
    <path d="M74 108 L146 108 L150 168 L70 168Z" fill="#77626e"/>
    <path d="M78 44 Q110 22 142 44 L142 104 Q110 122 78 104Z" fill="#8a7682"/>
    <rect x="88" y="66" width="44" height="9" rx="4" fill="#1c1216"/>
    ${eyes(100, 120, 70, 3.5, '#ffb15e')}
    <path d="M110 24 Q96 2 118 -2 Q112 16 126 26 Q112 34 110 24Z" fill="#ff7a26" transform="translate(0 14)"/>
    <path d="M110 126 Q94 150 110 174 Q126 150 110 126Z" fill="#ff9a3c"/>
    <path d="M62 124 L18 168 L30 226 L70 196Z" fill="#6e1f2a" stroke="#c98a3d" stroke-width="4"/>
    <path d="M158 124 L196 84" stroke="#d9d9d9" stroke-width="8" stroke-linecap="round"/>
    <path d="M196 84 L206 58" stroke="#ffb15e" stroke-width="10" stroke-linecap="round"/>`),

  hound: () => svgWrap(`
    ${glow(110, 160, 76, '#ff7a26', .24)}
    <ellipse cx="108" cy="176" rx="66" ry="44" fill="#6e2c14"/>
    <path d="M150 128 Q196 118 202 152 Q196 184 158 182 L138 160Z" fill="#8c3a18"/>
    <path d="M152 126 L146 88 L172 112Z M176 122 L184 86 L196 118Z" fill="#5c1d0a"/>
    ${eyes(178, 178, 146, 6, '#ffd98a')}
    <path d="M196 166 L186 178 L176 166 L168 180 L160 166" stroke="#fff3da" stroke-width="5" fill="none"/>
    <path d="M48 156 Q12 138 22 104 Q44 124 58 140Z" fill="#c94a16"/>
    <path d="M70 212 L64 248 M96 218 L94 248 M136 218 L140 248 M158 208 L168 248" stroke="#6e2c14" stroke-width="15" stroke-linecap="round"/>
    <path d="M84 140 Q110 122 136 140 Q124 160 110 164 Q96 160 84 140Z" fill="#ffb15e" opacity=".85"/>`),

  boss: () => svgWrap(`
    ${glow(110, 140, 96, '#ff6a1a', .34)}
    <path d="M96 110 Q30 52 6 84 Q36 100 28 134 Q58 122 66 156 Q86 134 98 142Z" fill="#4a1410"/>
    <path d="M124 110 Q190 52 214 84 Q184 100 192 134 Q162 122 154 156 Q134 134 122 142Z" fill="#4a1410"/>
    <path d="M110 66 Q64 92 58 162 L50 252 L170 252 L162 162 Q156 92 110 66Z" fill="#571f16"/>
    <path d="M110 66 Q84 86 82 120 Q84 150 110 154 Q136 150 138 120 Q136 86 110 66Z" fill="#2a0f0c"/>
    <path d="M82 74 Q58 34 84 14 Q94 44 98 66Z M138 74 Q162 34 136 14 Q126 44 122 66Z" fill="#c98a3d"/>
    ${eyes(98, 122, 116, 5.5, '#ffd98a')}
    <path d="M92 140 Q110 150 128 140" stroke="#ff9a3c" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M110 170 Q84 204 110 238 Q136 204 110 170Z" fill="#ff7a26"/>
    <path d="M110 194 Q98 214 110 230 Q122 214 110 194Z" fill="#ffe9ae"/>
    <path d="M60 150 L20 214 M160 150 L200 214" stroke="#571f16" stroke-width="21" stroke-linecap="round"/>
    ${glow(20, 222, 19, '#ff7a26', .95)}${glow(200, 222, 19, '#ff7a26', .95)}`),
};
