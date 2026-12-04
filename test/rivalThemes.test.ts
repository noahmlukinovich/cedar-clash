import { describe, expect, it } from 'vitest';
import { RIVAL_THEMES, isRivalThemeId, rivalThemeContext } from '../src/render/rivalThemes';

const context = () => ({fillStyle:'#000000',strokeStyle:'#000000'}) as unknown as CanvasRenderingContext2D;

describe('rival theme isolation', () => {
  it('only accepts the ten campus IDs', () => {
    expect(Object.keys(RIVAL_THEMES)).toHaveLength(10);
    for(const id of Object.keys(RIVAL_THEMES))expect(isRivalThemeId(id)).toBe(true);
    for(const id of [undefined,null,'home','Rival State U','__proto__','toString',{}])expect(isRivalThemeId(id)).toBe(false);
  });
  it('colors building material locally without changing the next unthemed context', () => {
    const raw=context(),themed=rivalThemeContext(raw,'liberty','dmc');
    themed.fillStyle='#bf5a3f';
    expect(raw.fillStyle).toBe('rgb(165,43,62)');
    const home=context();home.fillStyle='#bf5a3f';expect(home.fillStyle).toBe('#bf5a3f');
    const taylor=context();rivalThemeContext(taylor,'taylor','dmc').fillStyle='#bf5a3f';
    expect(taylor.fillStyle).not.toBe(raw.fillStyle);
  });
  it('preserves natural effects and stored coffee, including after another theme is cached', () => {
    for(const id of Object.keys(RIVAL_THEMES) as (keyof typeof RIVAL_THEMES)[]) {
      const raw=context();const themed=rivalThemeContext(raw,id,'rinnova');
      for(const color of ['#1e1b2b','#ffd870','#f2c49b','#a96630','#79401f','#382017','#c08a4e','#3fa8e0','#69b941']) {
        themed.fillStyle=color;expect(raw.fillStyle).toBe(color);
      }
      const lake=context();expect(rivalThemeContext(lake,id,'lake')).toBe(lake);
    }
  });
});
