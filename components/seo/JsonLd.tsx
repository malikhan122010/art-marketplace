/*
  STRUCTURED DATA (Stage 13b): a small block of facts in the format Google
  reads (schema.org), so search results can show price, availability and
  ratings. Invisible to visitors. "<" is escaped so text can't break out of
  the script tag.
*/
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function absolute(base: string, src: string) {
  return /^https?:\/\//.test(src) ? src : `${base}${src.startsWith("/") ? "" : "/"}${src}`;
}
