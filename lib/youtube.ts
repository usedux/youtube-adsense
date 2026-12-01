/**
 * Busca de canais pela YouTube Data API v3 (só leitura pública, com chave de API).
 * Aceita nome livre, @handle ou link (youtube.com/@x, /channel/UC..., /c/x).
 */
export type CanalBusca = {
  channelId: string;
  nome: string;
  handle: string | null;
  thumb: string | null;
  inscritos: number | null;
  videos: number | null;
};

const API = "https://www.googleapis.com/youtube/v3";

type ChannelItem = {
  id: string;
  snippet?: { title?: string; customUrl?: string; thumbnails?: { default?: { url?: string } } };
  statistics?: { subscriberCount?: string; videoCount?: string; hiddenSubscriberCount?: boolean };
};

function paraCanal(it: ChannelItem): CanalBusca {
  const s = it.statistics;
  return {
    channelId: it.id,
    nome: it.snippet?.title ?? "",
    handle: it.snippet?.customUrl ?? null,
    thumb: it.snippet?.thumbnails?.default?.url ?? null,
    inscritos: s && !s.hiddenSubscriberCount && s.subscriberCount ? Number(s.subscriberCount) : null,
    videos: s?.videoCount ? Number(s.videoCount) : null,
  };
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { next: { revalidate: 3600 } });
  if (!r.ok) throw new Error(`YouTube API ${r.status}`);
  return (await r.json()) as T;
}

export function interpretarEntrada(q: string): { handle?: string; id?: string; texto?: string } {
  const t = q.trim();
  const id = t.match(/(UC[\w-]{22})/);
  if (id) return { id: id[1] };
  const h = t.match(/(?:youtube\.com\/)?@([\w.\-]{3,30})/i);
  if (h) return { handle: "@" + h[1] };
  return { texto: t };
}

export async function buscarCanais(q: string, key: string): Promise<CanalBusca[]> {
  const e = interpretarEntrada(q);
  const parts = "part=snippet,statistics";
  if (e.id || e.handle) {
    const p = e.id ? `id=${encodeURIComponent(e.id)}` : `forHandle=${encodeURIComponent(e.handle!)}`;
    const d = await getJson<{ items?: ChannelItem[] }>(`${API}/channels?${parts}&${p}&key=${key}`);
    return (d.items ?? []).map(paraCanal);
  }
  const s = await getJson<{ items?: { id?: { channelId?: string } }[] }>(
    `${API}/search?part=snippet&type=channel&maxResults=6&q=${encodeURIComponent(e.texto!)}&key=${key}`,
  );
  const ids = (s.items ?? []).map((i) => i.id?.channelId).filter(Boolean) as string[];
  if (!ids.length) return [];
  const d = await getJson<{ items?: ChannelItem[] }>(`${API}/channels?${parts}&id=${ids.join(",")}&key=${key}`);
  const byId = new Map((d.items ?? []).map((i) => [i.id, paraCanal(i)]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as CanalBusca[];
}
