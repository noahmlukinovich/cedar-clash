import type { BuildingInst, GameState } from './state';

/** Idempotently combine legacy hero homes without touching any HeroState fields. */
export function mergeHeroHomes(s: GameState): void {
  const homes = s.buildings.filter(b => b.type === 'faculty' || b.type === 'presidents');
  if (!homes.length) return;
  const keep = homes.find(b => b.type === 'faculty') ?? homes[0];
  const level = Math.max(...homes.map(b => b.level > 0 ? b.type === 'presidents' ? 2 : b.level : 0));
  const pending = homes.filter(b => b.upgrade && (b.type === 'presidents' ? 2 : b.upgrade.to) > level);
  let upgrade: BuildingInst['upgrade'];
  if (pending.length) {
    // Parallel legacy construction becomes one project, complete after both original timers.
    upgrade = {
      to: Math.max(...pending.map(b => b.type === 'presidents' ? 2 : b.upgrade!.to)),
      end: Math.max(...pending.map(b => b.upgrade!.end)),
      total: Math.max(...pending.map(b => b.upgrade!.total)),
    };
  }
  keep.type = 'faculty';
  keep.level = level;
  if (upgrade) keep.upgrade = upgrade;
  else delete keep.upgrade;
  const removed = new Set(homes.filter(b => b !== keep).map(b => b.id));
  s.buildings = s.buildings.filter(b => !removed.has(b.id));
  // Keep the retained home's identity and position in every layout; drop retired sites.
  for (const layout of s.layouts) if (layout) for (const id of removed) delete layout.pos[id];
}
