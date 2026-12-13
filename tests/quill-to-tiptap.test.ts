import { describe, expect, it } from "vitest";
import { convertQuillHtml } from "../src/shared/quill-to-tiptap";
import { sanitizeRichText } from "../src/shared/rich-text";

const ui = '<span class="ql-ui" contenteditable="false"></span>';

describe("convertQuillHtml", () => {
  it("splits a Quill <ol> into bullet and numbered runs", () => {
    expect(convertQuillHtml(`<ol><li data-list="bullet">${ui}A</li><li data-list="bullet">${ui}B</li><li data-list="ordered">${ui}C</li></ol>`))
      .toBe("<ul><li>A</li><li>B</li></ul><ol><li>C</li></ol>");
  });
  it("nests indented items", () => {
    expect(convertQuillHtml(`<ol><li data-list="bullet">A</li><li data-list="bullet" class="ql-indent-1">A1</li><li data-list="bullet">B</li></ol>`))
      .toBe("<ul><li>A<ul><li>A1</li></ul></li><li>B</li></ul>");
  });
  it("turns checklist items into bullets", () => {
    expect(convertQuillHtml(`<ol><li data-list="checked">x</li><li data-list="unchecked">y</li></ol>`)).toBe("<ul><li>x</li><li>y</li></ul>");
  });
  it("converts alignment classes and code blocks", () => {
    expect(convertQuillHtml(`<p class="ql-align-center">Hi</p><h2 class="ql-align-right">T</h2>`))
      .toBe('<p style="text-align: center">Hi</p><h2 style="text-align: right">T</h2>');
    expect(convertQuillHtml(`<pre class="ql-syntax" spellcheck="false">x = 1</pre>`)).toBe("<pre><code>x = 1</code></pre>");
  });
  it("collapses runs of blank lines", () => {
    expect(convertQuillHtml(`<p>A</p><p><br></p><p><br></p><p><br></p><p>B</p>`)).toBe("<p>A</p><p></p><p>B</p>");
  });
  it("is idempotent and leaves Tiptap HTML alone", () => {
    const tiptap = '<ul><li><p>A</p></li></ul><p style="text-align: center">x</p>';
    expect(convertQuillHtml(tiptap)).toBe(tiptap);
    const once = sanitizeRichText(convertQuillHtml(`<ol><li data-list="bullet">${ui}A</li></ol><p class="ql-align-center">B</p>`));
    expect(sanitizeRichText(convertQuillHtml(once))).toBe(once);
  });
  it("handles lists at the edges, outdents, indent jumps and interruptions", () => {
    expect(convertQuillHtml(`<ol><li data-list="ordered">A</li><li data-list="ordered" class="ql-indent-1">A1</li><li data-list="ordered" class="ql-indent-2">A2</li><li data-list="ordered">B</li></ol>`))
      .toBe("<ol><li>A<ol><li>A1<ol><li>A2</li></ol></li></ol></li><li>B</li></ol>");
    expect(convertQuillHtml(`<ol><li data-list="bullet" class="ql-indent-3">deep</li></ol>`)).toBe("<ul><li>deep</li></ul>");
    expect(convertQuillHtml(`<ol><li data-list="bullet">A</li><li data-list="ordered" class="ql-indent-1">1</li></ol><p>after</p>`))
      .toBe("<ul><li>A<ol><li>1</li></ol></li></ul><p>after</p>");
    expect(convertQuillHtml(`<ol><li data-list="bullet">A</li><p>mid</p><li data-list="bullet">B</li></ol>`))
      .toBe("<ul><li>A</li></ul><p>mid</p><ul><li>B</li></ul>");
  });
  it("keeps ordinary lists and drops other ql classes", () => {
    expect(convertQuillHtml(`<ol><li>A</li></ol><p class="ql-font-serif ql-align-justify">x</p>`))
      .toBe('<ol><li>A</li></ol><p style="text-align: justify">x</p>');
    expect(convertQuillHtml(`<p class="ql-size-large">x</p>`)).toBe("<p>x</p>");
  });
  it("keeps alignment on list items", () => {
    expect(convertQuillHtml(`<ol><li data-list="bullet" class="ql-align-center">A</li><li data-list="bullet" class="ql-indent-1 ql-align-right">B</li></ol>`))
      .toBe('<ul><li style="text-align: center">A<ul><li style="text-align: right">B</li></ul></li></ul>');
  });
  it("converts Quill 2 code block containers and stays idempotent", () => {
    const html = '<div class="ql-code-block-container" spellcheck="false"><div class="ql-code-block" data-language="plain">line 1</div><div class="ql-code-block">a &lt; b</div></div>';
    const out = convertQuillHtml(html);
    expect(out).toBe("<pre><code>line 1\na &lt; b</code></pre>");
    expect(convertQuillHtml(out)).toBe(out);
    expect(sanitizeRichText(convertQuillHtml(sanitizeRichText(out)))).toBe(sanitizeRichText(out));
  });
});
