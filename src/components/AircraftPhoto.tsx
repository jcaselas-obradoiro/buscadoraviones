import { useEffect, useState } from 'react';
import { Plane } from 'lucide-react';
import { tr } from '../data/i18n';
import type { LangCode } from '../types/flight';

interface AircraftPhotoProps {
  wikiTitle: string;
  modelName: string;
  lang: LangCode;
}

interface WikiPhotoResult {
  src: string;
  creditUrl: string;
  author: string;
  license: string;
}

const photoCache = new Map<string, WikiPhotoResult | null>();

export default function AircraftPhoto({ wikiTitle, modelName, lang }: AircraftPhotoProps) {
  const [photo, setPhoto] = useState<WikiPhotoResult | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    const cached = photoCache.get(wikiTitle);
    if (cached !== undefined) {
      setPhoto(cached);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const api =
          'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&';
        const r1 = await fetch(
          api +
            'prop=pageimages&piprop=name|thumbnail&pithumbsize=640&pilicense=free&titles=' +
            encodeURIComponent(wikiTitle)
        );
        if (!r1.ok) throw new Error('wiki pageimages');
        const d1 = (await r1.json()) as {
          query?: { pages?: Record<string, { pageimage?: string; thumbnail?: { source?: string } }> };
        };
        const page = Object.values(d1.query?.pages || {})[0];
        if (!page?.thumbnail?.source || !page?.pageimage) {
          photoCache.set(wikiTitle, null);
          if (!cancelled) setPhoto(null);
          return;
        }

        const r2 = await fetch(
          api +
            'prop=imageinfo&iiprop=extmetadata|url&titles=' +
            encodeURIComponent('File:' + page.pageimage)
        );
        const d2 = r2.ok
          ? ((await r2.json()) as {
              query?: {
                pages?: Record<
                  string,
                  {
                    imageinfo?: Array<{
                      descriptionurl?: string;
                      extmetadata?: Record<string, { value?: string }>;
                    }>;
                  }
                >;
              };
            })
          : null;
        const info = Object.values(d2?.query?.pages || {})[0]?.imageinfo?.[0];
        const parseMeta = (key: string) => {
          const raw = info?.extmetadata?.[key]?.value || '';
          const doc = new DOMParser().parseFromString(raw, 'text/html');
          return (doc.body.textContent || '').trim();
        };

        const result: WikiPhotoResult = {
          src: page.thumbnail.source,
          creditUrl: info?.descriptionurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`,
          author: parseMeta('Artist') || tr(lang, 'ver autor', 'ver autor', 'see author'),
          license: parseMeta('LicenseShortName') || 'CC',
        };
        photoCache.set(wikiTitle, result);
        if (!cancelled) setPhoto(result);
      } catch {
        photoCache.set(wikiTitle, null);
        if (!cancelled) setPhoto(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [wikiTitle, lang]);

  if (!photo || imgFailed) {
    return (
      <div className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 flex flex-col items-center justify-center text-center gap-2">
        <Plane className="w-8 h-8 text-[var(--accent-main)]" aria-hidden="true" />
        <div className="text-sm font-semibold">{modelName}</div>
        <div className="text-xs text-[var(--text-muted)]">
          {tr(
            lang,
            'Silueta y ficha técnica de referencia',
            'Silueta e ficha técnica de referencia',
            'Reference aircraft profile'
          )}
        </div>
      </div>
    );
  }

  return (
    <figure className="mt-3 m-0">
      <img
        src={photo.src}
        alt={modelName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full max-h-[280px] object-cover rounded-lg border border-[var(--border-hairline)]"
      />
      <figcaption className="mt-1.5 text-xs text-[var(--text-muted)]">
        <a
          href={photo.creditUrl}
          target="_blank"
          rel="noreferrer"
          className="underline hover:opacity-80"
        >
          {tr(lang, 'Foto', 'Foto', 'Photo')}: {photo.author} ({photo.license}), Wikimedia Commons
        </a>
      </figcaption>
    </figure>
  );
}
