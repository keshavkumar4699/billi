import { C } from '../../theme.ts';
import { fill, line, oval, type Art } from '../draw.ts';
import { Heap, at, blob, block, cloud, courses, dashes, dice, leaf, mix, rough, shape, steps, stroke, ticks } from './craft.ts';

/** A clean, quiet, half-empty room with painted bricks and one high window. The light is kind, but it isn't home. */
export function shelter(): Art {
  const r = dice(301), high = new Heap(), low = new Heap(), mark = new Heap(), slabs = new Heap(), rest = new Heap(), kind = new Heap();
  courses(r, -720, 720, steps(126, 920, 21), [44, 52], (x0, y0, x1, y1) => high.cut(r.one(['#9FB0B7', '#A4B5BB', '#9BADB4', '#A1B2B9']), rough(r, x0 + 1, y0 + 1, x1 - 1, y1 - 1, 0.7), 1));
  courses(r, -720, 720, steps(34, 118, 21), [44, 52], (x0, y0, x1, y1) => low.cut(r.one(['#8799A1', '#8C9EA6', '#82949D', '#8A9CA4']), rough(r, x0 + 1, y0 + 1, x1 - 1, y1 - 1, 0.7), 1));
  mark.ink('#8FA2A9', 1.4, Array.from({ length: 60 }, () => ticks(r, r.in(-700, 700), r.in(130, 700), 2, 4.4, 5)).join(''), 0.7); mark.ink('#B2C0C5', 1.3, dashes(r, 46, -700, 700, 130, 700, [8, 22], 0.4), 0.55); mark.ink('#7D9099', 1.4, `M${at(-104, 372)}L${at(-92, 356)}L${at(-96, 340)}L${at(-82, 322)}M${at(-92, 356)}L${at(-78, 350)}M${at(236, 118)}L${at(244, 100)}L${at(238, 86)}`);
  // Slabs of stone that grow as they come nearer.
  for (let y = 22, d = 13, w = 78; y > -330; y -= d, d *= 1.5, w *= 1.18) courses(r, -760, 760, [y - d, y], [w, w * 1.16], (x0, y0, x1, y1) => { slabs.cut(r.one(['#7C8F98', '#81949D', '#788B94', '#7F929B']), rough(r, x0 + 1.1, y0 + 0.9, x1 - 1.1, y1 - 0.9, 0.8), 1.4); if (r() > 0.45) mark.ink('#6E818A', 1.3, dashes(r, 2, x0 + 8, x1 - 8, y0 + 3, y1 - 3, [8, 24], 0.8), 0.8); if (r() > 0.6) mark.ink('#90A2AA', 1.3, dashes(r, 1, x0 + 8, x1 - 8, y0 + 3, y1 - 3, [12, 30], 0.6), 0.8); });
  // One high window, with a sprout that somebody waters.
  const x = -213, y = 377, w = 100, h = 72;
  rest.cut('#7E919A', block(x - 13, y - 14, x + w + 13, y + h + 12)); rest.cut('#8EA0A8', shape([[x - 13, y - 14], [x + w + 13, y - 14], [x + w, y], [x, y]])); rest.cut('#DCE3E2', block(x - 5, y - 5, x + w + 5, y + h + 5)); rest.cut('#DDE8E6', block(x, y, x + w, y + h)); rest.cut('#E9F0EA', shape([[x, y], [x + w, y], [x + w, y + 30], [x + w * 0.5, y + 36], [x, y + 27]]));
  rest.cut('#FAFBF6', `${cloud(r, x + 30, y + 33, 24, 12, 6)}${cloud(r, x + 72, y + 50, 20, 9, 6)}`); rest.cut('#B7C7B2', `M${at(x, y)}L${at(x, y + 15)}Q${at(x + 24, y + 22)} ${at(x + 46, y + 13)}T${at(x + w, y + 12)}L${at(x + w, y)}Z`);
  rest.cut('#F2F5F1', `${block(x + w / 2 - 2.6, y, x + w / 2 + 2.6, y + h)}${block(x, y + h * 0.5 - 2.2, x + w, y + h * 0.5 + 2.2)}`); rest.cut('#CBD5D5', `${block(x + w / 2 + 1.2, y, x + w / 2 + 2.6, y + h)}${block(x, y + h * 0.5 - 2.2, x + w, y + h * 0.5 - 0.8)}`);
  rest.cut('#D3DCDB', block(x - 17, y - 14, x + w + 17, y - 5)); rest.cut('#F0F3EF', block(x - 17, y - 7.4, x + w + 17, y - 5)); rest.cut('#8FA2A9', block(x - 14, y - 19, x + w + 14, y - 14));
  kind.ink('#6E8A58', 2, `M${at(x + w - 15, y + 8)}Q${at(x + w - 17, y + 18)} ${at(x + w - 14, y + 27)}`); kind.cut('#7C9A5E', leaf(x + w - 15, y + 18, 15, 8, -58, -2) + leaf(x + w - 15, y + 22, 14, 7.6, 52, 2)); kind.cut('#9DB87A', leaf(x + w - 14, y + 26, 11, 6, 6)); kind.cut('#B4603A', shape([[x + w - 22, y - 5], [x + w - 8, y - 5], [x + w - 6, y + 7], [x + w - 24, y + 7]])); kind.cut('#C97A54', block(x + w - 25, y + 5, x + w - 5, y + 9));
  // The light it lets in, in two panes.
  const beam = (a: number, b: number): Art => [fill(shape([[x + a * w, y + h], [x + b * w, y + h], [-176 + b * 156, 22], [-176 + a * 156, 22]]), '#D7E0E0', 0.24), fill(shape([[-176 + a * 156, 22], [-176 + b * 156, 22], [-188 + b * 214, -60], [-188 + a * 214, -60]]), '#B9C8CB', 0.62)];
  // Two full bowls by the wall, for whoever waits here.
  kind.cut('#1F1D17', `${blob(r, -254, 9, 25, 4, 10, 0.03)}${blob(r, -203, 9, 25, 4, 10, 0.03)}`, 0, 0.12); kind.cut('#5F747D', shape([[-274, 27], [-234, 27], [-239, 10], [-269, 10]])); kind.cut('#C9D8DA', blob(r, -254, 27, 20, 4, 12, 0)); kind.cut('#8FB0B2', blob(r, -254, 26.6, 16, 2.8, 12, 0)); kind.cut('#D9C9A2', shape([[-223, 27], [-183, 27], [-188, 10], [-218, 10]])); kind.cut('#F1E6C8', blob(r, -203, 27, 20, 4, 12, 0)); kind.cut('#A8743F', steps(0, 8, 1).map((i) => blob(r, -216 + i * 3.3, 28 + (i % 3) * 1.7, 3.2, 2.4, 6, 0.1)).join('')); kind.ink('#B9A878', 1.6, `${stroke([-216, 18], [-190, 18])}`); kind.ink('#8499A2', 1.6, `${stroke([-267, 18], [-241, 18])}`);
  // Where the collar hangs: a small board that says this place is hers.
  const board = '#8D7656', wide = new Heap();
  // Further along, for a wide screen: a shut door, and folded blankets on a bench.
  wide.cut('#81949D', block(-548, 22, -428, 300)); wide.cut('#C3CED0', block(-540, 22, -436, 292)); wide.cut('#A9B8BD', block(-534, 22, -442, 286)); wide.cut('#98A9AF', `${block(-522, 40, -454, 120)}`); wide.cut('#DCE6E4', blob(r, -488, 222, 27, 27, 12, 0)); wide.cut('#F2F0DC', blob(r, -488, 222, 21, 21, 12, 0)); wide.cut(C.brass, blob(r, -452, 146, 5, 5, 8, 0));
  wide.cut('#6E5B42', `${shape([[346, 52], [354, 52], [352, 8], [345, 8]])}${shape([[520, 52], [528, 52], [530, 8], [523, 8]])}`); wide.cut(board, rough(r, 336, 52, 538, 62, 0.6)); wide.cut('#C9B98F', rough(r, 352, 62, 432, 76, 1.2), 3); wide.cut('#A9575A', rough(r, 356, 77, 428, 90, 1.2), 3); wide.cut('#8FA9AB', rough(r, 360, 91, 426, 103, 1.2), 3); wide.ink('#FFFFFF', 1.4, `${stroke([366, 84], [420, 84])}${stroke([366, 68], [424, 68])}`, 0.4); wide.cut('#C9D3D4', rough(r, 462, 62, 516, 92, 1)); wide.ink('#8FA0A6', 1.6, `${stroke([472, 82], [506, 82])}${stroke([472, 74], [498, 74])}`);
  return [
    fill(block(-2000, 30, 2000, 1500), '#93A5AC'), ...high.art(), fill(block(-2000, 30, 2000, 120), '#788B94'), ...low.art(), fill(block(-2000, 117, 2000, 124), '#B3C1C6'), fill(block(-2000, 117, 2000, 119), '#9DADB4'), fill(block(-2000, 20, 2000, 35), '#A5B3B9'), fill(block(-2000, 32, 2000, 35), '#C1CCCF'),
    fill(block(-2000, -500, 2000, 22), '#6C7F88'), ...slabs.art(), ...mark.art(), ...rest.art(), ...wide.art(), ...beam(0, 0.47), ...beam(0.53, 1), ...kind.art(),
    line([[-160, 300], [-138, 250], [-116, 190], [-150, 214], [-96, 130], [-122, 96], [-70, 80], [-134, 150], [-86, 60], [-170, 352]].map(([u, v]) => stroke([u, v], [u + 0.1, v])).join(''), '#F4F7F3', 2.6, { o: 0.7 }),
    fill(rough(r, 82, 237, 140, 262, 0.8), C.ink, 0.1), fill(rough(r, 80, 240, 140, 265, 0.8), board), line(`${stroke([83, 262.6], [137, 262.6])}${dashes(r, 3, 84, 136, 244, 258, [14, 26], 0.6)}`, mix(board, '#FFFFFF', 0.2), 1.2), line(stroke([85, 252], [85.1, 252]) + stroke([135, 252], [135.1, 252]), '#5E4C34', 3), oval(-40, 3, 104, 7, C.ink, 0.1),
  ];
}
