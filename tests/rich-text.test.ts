import { describe, expect, it } from "vitest";
import { sanitizeRichText } from "../src/shared/rich-text";

const ID = "6b1d6f8cfc505d655e67e06e";

describe("sanitizeRichText", () => {
  it("keeps every element of the HTML contract", () => {
    const out = sanitizeRichText(
      `<h2 style="text-align: center">H</h2><h3>h</h3><p style="text-align: right">a <strong>b</strong> <em>c</em> <u>d</u> <s>e</s></p>` +
        `<ul><li><p>x</p><ul><li>y</li></ul></li></ul><ol start="3"><li>z</li></ol><blockquote><p>q</p></blockquote>` +
        `<p><span style="color: #582F31; font-size: 1.25em">c</span><span style="color: rgb(88, 47, 49)">r</span>` +
        `<mark data-color="#fef3c7" style="background-color: #fef3c7; color: inherit">m</mark></p>` +
        `<div data-spacer="m"></div><pre><code>k</code></pre>`
    );
    for (const frag of ["<h2", "text-align:center", "<h3>", "<strong>b</strong>", "<em>c</em>", "<u>d</u>", "<s>e</s>",
      "<ul><li><p>x</p><ul><li>y</li></ul></li></ul>", '<ol start="3">', "<blockquote>", "color:#582F31", "font-size:1.25em",
      "rgb(88, 47, 49)", '<mark data-color="#fef3c7"', "background-color:#fef3c7", '<div data-spacer="m"></div>', "<pre><code>k</code></pre>"]) {
      expect(out).toContain(frag);
    }
  });

  it("keeps story images only when allowed, and only from our media URL", () => {
    const fig = `<figure data-align="left" data-media-id="${ID}"><img src="/api/public/media/${ID}" alt="A"><figcaption>Cap</figcaption></figure>`;
    expect(sanitizeRichText(fig, { allowImages: true })).toContain(`src="/api/public/media/${ID}"`);
    expect(sanitizeRichText(fig, { allowImages: true })).toContain('data-align="left"');
    const without = sanitizeRichText(`<p>a</p>${fig}`);
    expect(without).toBe("<p>a</p>"); // figure removed with its caption text
    expect(sanitizeRichText(`<figure><img src="https://evil.test/x.png"></figure>`, { allowImages: true })).not.toContain("<img");
    expect(sanitizeRichText(`<img src="data:image/png;base64,AAAA">`, { allowImages: true })).not.toContain("<img");
  });

  it("removes scripts, handlers, javascript: links and unknown styles", () => {
    const out = sanitizeRichText(
      `<p onclick="x()" class="ql-align-center">a</p><script>alert(1)</script><a href="javascript:alert(1)">j</a>` +
        `<span style="position: fixed; background-image: url(x); font-size: 40px">s</span><iframe src="x"></iframe>`
    );
    expect(out).not.toMatch(/onclick|script|alert|javascript|position|url\(|40px|iframe|class=/);
  });

  it("fixes bare-domain links and opens web links in a new tab", () => {
    expect(sanitizeRichText(`<a href="gaza1st.com">g</a>`)).toContain('href="https://gaza1st.com"');
    expect(sanitizeRichText(`<a href="https://a.org">a</a>`)).toContain('target="_blank"');
    expect(sanitizeRichText(`<a href="https://a.org">a</a>`)).toContain('rel="noopener noreferrer nofollow"');
    expect(sanitizeRichText(`<a href="mailto:a@b.org">m</a>`)).not.toContain("target=");
  });

  it("collapses runs of empty paragraphs into one", () => {
    expect(sanitizeRichText(`<p>a</p><p><br></p><p></p><p><br /></p><p>b</p>`)).toBe("<p>a</p><p></p><p>b</p>");
  });

  it("drops pasted-office formatting but keeps structure", () => {
    const out = sanitizeRichText(
      `<b id="docs-internal-guid-1" style="font-weight:normal"><span style="font-size:11pt;font-family:Arial;color:#000000;">Hello</span></b>` +
        `<ul class="MsoList"><li style="list-style-type:disc"><span>One</span></li></ul>`
    );
    expect(out).toContain("color:#000000");
    expect(out).toContain("<ul><li>");
    expect(out).not.toMatch(/11pt|Arial|docs-internal|MsoList|list-style-type/);
  });

  it("keeps mark data-color only when it is a plain colour", () => {
    const bad = sanitizeRichText(`<mark data-color="red;background-image:url(https://evil.test/t)" style="background-color: #fef3c7">m</mark>`);
    expect(bad).not.toMatch(/data-color|evil|url\(/);
    expect(bad).toContain("background-color:#fef3c7");
    expect(sanitizeRichText(`<mark data-color="rgb(1, 2, 3)">m</mark>`)).toContain('data-color="rgb(1, 2, 3)"');
  });

  it("drops xmp, iframe and similar tags together with their contents", () => {
    const out = sanitizeRichText(`<p>a</p><xmp><img src=x onerror=alert(1)></xmp><iframe>secret</iframe><noembed>n1</noembed><title>t1</title><template>t2</template>`);
    expect(out).toBe("<p>a</p>");
  });
});
