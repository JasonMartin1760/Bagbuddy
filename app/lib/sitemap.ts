export {SITE_URL} from '~/lib/seo';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function xmlResponse(body: string): Response {
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n' + body + '\n',
    {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'max-age=' + 60 * 60 * 24,
      },
    },
  );
}
