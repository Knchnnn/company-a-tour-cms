// Small, safe Markdown renderer for blog posts. All input is HTML-escaped first.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const safeUrl = (u: string) => (/^(https?:\/\/|\/|#|mailto:)/i.test(u) ? u : "#");

function inline(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t, u) => `<a href="${safeUrl(u)}" rel="noopener">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
}

export function renderMarkdown(md: string): string {
  const blocks = esc(md.replace(/\r\n/g, "\n")).split(/\n{2,}/);
  const out: string[] = [];
  for (const raw of blocks) {
    const block = raw.trim();
    if (!block) continue;
    const img = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img) {
      const url = safeUrl(img[2]);
      out.push(`<figure><img src="${url}" alt="${img[1]}" loading="lazy" decoding="async" /><figcaption>${img[1]}</figcaption></figure>`);
    } else if (/^#{2,3} /.test(block)) {
      const level = block.startsWith("###") ? 3 : 2;
      out.push(`<h${level}>${inline(block.replace(/^#{2,3} /, ""))}</h${level}>`);
    } else if (block.split("\n").every((l) => /^[-*] /.test(l))) {
      out.push("<ul>" + block.split("\n").map((l) => `<li>${inline(l.replace(/^[-*] /, ""))}</li>`).join("") + "</ul>");
    } else if (block.split("\n").every((l) => /^\d+\. /.test(l))) {
      out.push("<ol>" + block.split("\n").map((l) => `<li>${inline(l.replace(/^\d+\. /, ""))}</li>`).join("") + "</ol>");
    } else if (block.split("\n").every((l) => /^&gt; ?/.test(l))) {
      out.push(`<blockquote>${inline(block.split("\n").map((l) => l.replace(/^&gt; ?/, "")).join(" "))}</blockquote>`);
    } else {
      out.push(`<p>${inline(block.replace(/\n/g, "<br />"))}</p>`);
    }
  }
  return out.join("\n");
}
