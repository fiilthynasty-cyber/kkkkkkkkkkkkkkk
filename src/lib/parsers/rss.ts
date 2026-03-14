export interface RssItem {
  title: string;
  link: string;
  pubDate: string;
  description: string;
}

export async function fetchRssItems(feedUrl: string): Promise<RssItem[]> {
  const response = await fetch(feedUrl, { next: { revalidate: 300 } });
  if (!response.ok) return [];
  const xml = await response.text();

  const items = xml.split("<item>").slice(1).map((chunk) => {
    const title = getTag(chunk, "title");
    const link = getTag(chunk, "link");
    const pubDate = getTag(chunk, "pubDate");
    const description = getTag(chunk, "description");
    return { title, link, pubDate, description };
  });

  return items.filter((item) => item.title && item.link);
}

function getTag(xml: string, tag: string): string {
  const start = xml.indexOf(`<${tag}>`);
  const end = xml.indexOf(`</${tag}>`);
  if (start === -1 || end === -1) return "";
  return xml.slice(start + tag.length + 2, end).replace(/<!\[CDATA\[|\]\]>/g, "").trim();
}
