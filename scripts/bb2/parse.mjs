// Analyse une fiche Pokémon du wiki Boundless Black 2 (HTML anglais) → RawForm
import * as cheerio from 'cheerio';

const idFrom = (href, kind) => Number(href?.match(new RegExp(`#${kind}-(\\d+)`))?.[1]) || null;
const clean = (s) => s.replace(/\s+/g, ' ').trim();

export function parsePage(html, entry) {
  const $ = cheerio.load(html);
  const text = (el) => clean($(el).text());
  const ownText = (el) => clean($(el).clone().children('small, .learn-values, details').remove().end().text());

  const p = {
    key: entry.key, name: entry.n, national: entry.d, group: entry.g, types: entry.t,
    stats: entry.s, total: entry.v, url: entry.u, icon: entry.i ?? null,
    height: null, weight: null,
    sprite: $('[data-sprite-view="front-normal"] img').attr('src') ?? null,
    shiny: $('[data-sprite-view="front-shiny"] img').attr('src') ?? null,
  };
  const hw = text('.wk-formnote').match(/Height ([\d.]+) m · Weight ([\d.]+) kg/);
  if (hw) [p.height, p.weight] = [Number(hw[1]), Number(hw[2])];

  p.abilities = $('#abilities .wk-abilityslots > div').map((_, d) => ({
    id: idFrom($(d).find('a').attr('href'), 'ability'),
    name: text($(d).find('a')),
    hidden: /hidden/i.test(text($(d).find('small'))),
    desc: text($(d).find('p')),
  })).get();

  p.encounters = $('#acquisition ul.wk-wild > li').map((_, li) => {
    const place = $(li).children('div').first();
    return {
      location: text(place.find('strong').first()),
      detail: text(place.children('p').first()),
      rate: text($(li).find('.wk-odds strong')),
      level: text($(li).find('.wk-odds small')),
      story: place.find('.wk-spoiler p').length ? text(place.find('.wk-spoiler p')) : null,
    };
  }).get();

  p.special = $('#acquisition > details.wk-disclose').filter((_, d) => !$(d).find('ul.wk-wild').length).map((_, d) => ({
    title: ownText($(d).children('summary')),
    facts: $(d).find('dl.wk-facts > dt').map((_, dt) => [[text(dt), text($(dt).next('dd'))]]).get(),
  })).get();

  const edge = (_, li) => {
    const links = $(li).find('.family-connection > a');
    return {
      kind: $(li).attr('data-kind') ?? null,
      from: text(links.eq(0)), fromUrl: links.eq(0).attr('href') ?? null,
      to: text(links.eq(1)), toUrl: links.eq(1).attr('href') ?? null,
      condition: text($(li).find('.family-condition')).replace(/^→\s*/, ''),
      find: $(li).find('.wk-pickups li').map((_, x) => [text($(x).find('strong')), text($(x).find('p'))].filter(Boolean).join(' — ')).get(),
    };
  };
  p.evolutions = $('#relations > ol.family-edges > li').map(edge).get();
  p.transformations = $('#relations .form-transformations li[data-kind]').map(edge).get();

  p.learnset = {};
  p.moves = {};
  $('[data-learnset-method]').each((_, block) => {
    p.learnset[$(block).attr('data-learnset-method')] = $(block).find('tbody tr').map((_, tr) => {
      const a = $(tr).find('th a');
      const id = idFrom(a.attr('href'), 'move');
      const tds = $(tr).children('td');
      const cat = tds.last();
      const v = text(cat.find('.learn-values')).match(/Power (\S+) · Accuracy (\S+) · (\S+) PP/);
      p.moves[id] = { name: text(a), type: text(tds.eq(-2).find('.wk-type')), category: ownText(cat),
        power: v?.[1] ?? null, accuracy: v?.[2] ?? null, pp: v?.[3] ?? null };
      const first = $(tr).children().first(); // niveau / CT : seulement si la cellule précède le nom
      return { move: id, at: first.is('td') ? text(first) : null };
    }).get();
  });
  return p;
}
