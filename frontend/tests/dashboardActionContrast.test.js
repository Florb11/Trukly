import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/components/DashboardAction.css', import.meta.url), 'utf8');
const stops = [...css.matchAll(/--button-top:(#[a-f0-9]{6}); --button-bottom:(#[a-f0-9]{6})/g)];
const rgb = hex => hex.slice(1).match(/../g).map(value => parseInt(value, 16));
const luminance = channels => channels.map(channel => channel / 255)
  .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((total, channel, index) => total + channel * [0.2126, 0.7152, 0.0722][index], 0);

test('white action labels meet AA contrast throughout every gradient and its hover state', () => {
  assert.equal(stops.length, 5);
  const brightness = Number(css.match(/filter:brightness\(([\d.]+)\)/)[1]);
  for (const [, top, bottom] of stops) {
    for (const filter of [1, brightness]) {
      for (let step = 0; step <= 20; step++) {
        const color = rgb(top).map((value, index) => Math.min(255, (value + (rgb(bottom)[index] - value) * step / 20) * filter));
        const contrast = 1.05 / (luminance(color) + 0.05);
        assert.ok(contrast >= 4.5, `${top} → ${bottom}, brightness ${filter}: ${contrast}`);
      }
    }
  }
});
