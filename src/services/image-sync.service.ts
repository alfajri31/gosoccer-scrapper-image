import mongoose from 'mongoose';
import type { Browser, Page } from 'puppeteer' with {
  'resolution-mode': 'import',
};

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

const IMAGE_SYNC_TARGETS = [
  'countries',
  'leagues',
  'cups',
  'teams',
  'players',
  'coaches',
  'stadiums',
  'referees',
] as const satisfies readonly ImageSyncTarget[];

let activeBrowser: Browser | undefined;
let isShuttingDown = false;

export interface ImageSyncResult {
  target: ImageSyncTarget;
  found: number;
  saved: number;
  missing: number;
  failed: number;
}

async function shutdown(signal: 'SIGINT' | 'SIGTERM'): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  if (activeBrowser?.connected) {
    await activeBrowser.close();
  }

  process.exit(signal === 'SIGINT' ? 130 : 143);
}

process.once('SIGINT', () => {
  void shutdown('SIGINT');
});
process.once('SIGTERM', () => {
  void shutdown('SIGTERM');
});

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

async function configurePage(page: Page): Promise<void> {
  await page.evaluateOnNewDocument(
    'globalThis.__name = (target) => target;',
  );
  await page.setViewport({ width: 1280, height: 800 });
  await page.setUserAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
      'AppleWebKit/537.36 (KHTML, like Gecko) ' +
      'Chrome/150.0.0.0 Safari/537.36',
  );
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const blockedTypes = new Set(['image', 'media', 'font']);

    if (blockedTypes.has(request.resourceType())) {
      void request.abort();
      return;
    }

    void request.continue();
  });
}

async function scrapeImageUrl(
  page: Page,
  sourceUrl: string,
): Promise<string | null> {
  await page.goto(sourceUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });

  return page.evaluate(() => {
    const normalizeUrl = (value: string | null | undefined): string | null => {
      if (!value) {
        return null;
      }

      try {
        return new URL(value, window.location.href).href;
      } catch {
        return null;
      }
    };
    const infobox = document.querySelector<HTMLElement>('table.infobox');
    const candidates = [
      infobox?.querySelector<HTMLImageElement>(
        'tr:first-child img:not(.mw-file-element[alt="Edit"])',
      ),
      infobox?.querySelector<HTMLImageElement>('img.mw-file-element'),
      infobox?.querySelector<HTMLImageElement>('img'),
    ];

    for (const image of candidates) {
      const source = normalizeUrl(
        image?.getAttribute('src') ?? image?.getAttribute('data-src'),
      );

      if (source) {
        return source;
      }
    }

    return normalizeUrl(
      document.querySelector<HTMLMetaElement>('meta[property="og:image"]')
        ?.content,
    );
  });
}

async function syncDocumentImages(
  page: Page,
  target: ImageSyncTarget,
): Promise<ImageSyncResult> {
  const collection = mongoose.connection.collection(target);
  const documents = await collection
    .find({
      sourceUrl: {
        $type: 'string',
        $ne: '',
      },
    })
    .project({
      _id: 1,
      name: 1,
      sourceUrl: 1,
    })
    .toArray();
  const result: ImageSyncResult = {
    target,
    found: documents.length,
    saved: 0,
    missing: 0,
    failed: 0,
  };

  for (const document of documents) {
    const name =
      typeof document.name === 'string' ? document.name : String(document._id);
    const sourceUrl =
      typeof document.sourceUrl === 'string' ? document.sourceUrl : undefined;

    if (!sourceUrl) {
      result.missing += 1;
      continue;
    }

    try {
      const imageUrl = await scrapeImageUrl(page, sourceUrl);
      const additionalFields =
        target === 'countries'
          ? { flagUrl: imageUrl }
          : target === 'leagues' || target === 'teams'
            ? { logoUrl: imageUrl }
            : {};

      await collection.updateOne(
        { _id: document._id },
        {
          $set: {
            imageUrl,
            mobileImageUrl: imageUrl,
            ...additionalFields,
          },
        },
      );

      if (imageUrl) {
        result.saved += 1;
        console.log(`[image-sync] ${target}/${name}: image saved`);
      } else {
        result.missing += 1;
        console.log(`[image-sync] ${target}/${name}: image not available`);
      }
    } catch (error) {
      result.failed += 1;
      console.error(
        `[image-sync] ${target}/${name}: failed`,
        error instanceof Error ? error.message : error,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  console.log(
    `[image-sync] ${target}: found=${result.found}, saved=${result.saved}, missing=${result.missing}, failed=${result.failed}`,
  );

  return result;
}

export function syncCountryImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'countries');
}

export function syncLeagueImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'leagues');
}

export function syncCupImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'cups');
}

export function syncTeamImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'teams');
}

export function syncPlayerImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'players');
}

export function syncCoachImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'coaches');
}

export function syncStadiumImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'stadiums');
}

export function syncRefereeImage(page: Page): Promise<ImageSyncResult> {
  return syncDocumentImages(page, 'referees');
}

const IMAGE_SYNC_HANDLERS: Record<
  ImageSyncTarget,
  (page: Page) => Promise<ImageSyncResult>
> = {
  countries: syncCountryImage,
  leagues: syncLeagueImage,
  cups: syncCupImage,
  teams: syncTeamImage,
  players: syncPlayerImage,
  coaches: syncCoachImage,
  stadiums: syncStadiumImage,
  referees: syncRefereeImage,
};

export async function runImageSync(
  requestedTarget?: string,
): Promise<void> {
  const targets = requestedTarget
    ? [resolveImageSyncTarget(requestedTarget)]
    : [...IMAGE_SYNC_TARGETS];
  const { default: puppeteer } = await import('puppeteer');

  try {
    activeBrowser = await puppeteer.launch({
      headless: process.env.PUPPETEER_HEADLESS !== 'false',
    });
    const page = await activeBrowser.newPage();
    await configurePage(page);

    console.log(`[image-sync] Targets: ${targets.join(', ')}`);

    for (const target of targets) {
      await IMAGE_SYNC_HANDLERS[target](page);
    }
  } finally {
    if (activeBrowser?.connected) {
      await activeBrowser.close();
    }

    activeBrowser = undefined;
  }
}
