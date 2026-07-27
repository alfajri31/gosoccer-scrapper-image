export type ImageSyncTarget =
  | 'countries'
  | 'leagues'
  | 'cups'
  | 'teams'
  | 'players'
  | 'coaches'
  | 'stadiums'
  | 'referees';

const IMAGE_SYNC_TARGET_ALIASES: Record<string, ImageSyncTarget> = {
  country: 'countries',
  countries: 'countries',
  league: 'leagues',
  leagues: 'leagues',
  cup: 'cups',
  cups: 'cups',
  team: 'teams',
  teams: 'teams',
  player: 'players',
  players: 'players',
  coach: 'coaches',
  coaches: 'coaches',
  stadium: 'stadiums',
  stadiums: 'stadiums',
  referee: 'referees',
  referees: 'referees',
};

export function resolveImageSyncTarget(
  requestedTarget: string,
): ImageSyncTarget {
  const normalizedTarget = requestedTarget
    .toLowerCase()
    .replace(/[_\s]/g, '-');
  const target = IMAGE_SYNC_TARGET_ALIASES[normalizedTarget];

  if (!target) {
    throw new Error(
      `Unknown image sync target "${requestedTarget}". Use countries, leagues, cups, teams, players, coaches, stadiums, or referees.`,
    );
  }

  return target;
}

async function syncDocumentImages(target: ImageSyncTarget): Promise<void> {
  console.log(`[image-sync] ${target}: sync implementation is empty`);
}

export async function runImageSync(
  requestedTarget?: string,
): Promise<void> {
  if (requestedTarget) {
    const target = resolveImageSyncTarget(requestedTarget);
    console.log(`[image-sync] Starting only ${target}`);
    await syncDocumentImages(target);
    return;
  }

  console.log('[image-sync] No target selected; sync implementation is empty');
}
