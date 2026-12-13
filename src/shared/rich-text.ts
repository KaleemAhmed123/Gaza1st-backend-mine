import sanitizeHtml from "sanitize-html";
import { z } from "zod";

export interface SanitizeOptions {
  allowImages?: boolean;
}

export const PUBLIC_MEDIA_SRC = /^\/api\/public\/media\/([a-f0-9]{24})$/;

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_COLOR = /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const WEB_SCHEME = /^https?:/i;
const MEDIA_ID = /^[a-f0-9]{24}$/;
const EMPTY_PARAGRAPHS = /(?:<p>(?:\s|<br\s*\/?>)*<\/p>\s*){2,}/g;

const TAGS = ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "pre", "code", "a", "span", "mark", "div"];
const DROPPED_WITH_CONTENT = ["script", "style", "textarea", "option", "xmp", "iframe", "noembed", "noframes", "noscript", "title", "template"];
const IMAGE_TAGS = ["figure", "img", "figcaption"];

function buildOptions(allowImages: boolean): sanitizeHtml.IOptions {
  return {
    allowedTags: allowImages ? [...TAGS, ...IMAGE_TAGS] : TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      ol: ["start"],
      div: ["data-spacer"],
      span: ["style"],
      mark: ["style", "data-color"],
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
      figure: ["data-align", "data-media-id"],
      img: ["src", "alt"]
    },
    allowedStyles: {
      "*": {
        color: [HEX_COLOR, RGB_COLOR, /^inherit$/],
        "background-color": [HEX_COLOR, RGB_COLOR],
        "font-size": [/^(?:0\.875|1\.25|1\.5)em$/],
        "text-align": [/^(?:left|center|right|justify)$/]
      }
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    // Without images, a figure goes with its caption text.
    nonTextTags: allowImages ? DROPPED_WITH_CONTENT : [...DROPPED_WITH_CONTENT, "figure"],
    transformTags: {
      a: (tagName, attribs) => {
        const next = { ...attribs };
        let href = (next.href ?? "").trim();
        if (href && !HAS_SCHEME.test(href) && !href.startsWith("/") && !href.startsWith("#")) {
          href = `https://${href}`;
        }
        next.href = href;
        if (WEB_SCHEME.test(href)) {
          next.target = "_blank";
          next.rel = "noopener noreferrer nofollow";
        } else {
          delete next.target;
          delete next.rel;
        }
        return { tagName, attribs: next };
      },
      mark: (tagName, attribs) => {
        const next = { ...attribs };
        const color = (next["data-color"] ?? "").trim();
        if (next["data-color"] !== undefined && !(HEX_COLOR.test(color) || RGB_COLOR.test(color))) delete next["data-color"];
        return { tagName, attribs: next };
      },
      div: (tagName, attribs) => {
        const next = { ...attribs };
        if (next["data-spacer"] !== undefined && !/^[sml]$/.test(next["data-spacer"])) delete next["data-spacer"];
        return { tagName, attribs: next };
      },
      figure: (tagName, attribs) => {
        const next = { ...attribs };
        if (next["data-align"] !== undefined && !/^(?:left|right|center|full)$/.test(next["data-align"])) delete next["data-align"];
        if (next["data-media-id"] !== undefined && !MEDIA_ID.test(next["data-media-id"])) delete next["data-media-id"];
        return { tagName, attribs: next };
      }
    },
    exclusiveFilter: (frame) => frame.tag === "img" && !PUBLIC_MEDIA_SRC.test(frame.attribs.src ?? "")
  };
}

const WITHOUT_IMAGES = buildOptions(false);
const WITH_IMAGES = buildOptions(true);

/**
 * Cleans admin-authored rich text once, at save time, so everything stored and served is safe.
 * Allowlist only; images are allowed solely when `allowImages` is set and only from our own media URL.
 */
export function sanitizeRichText(html: string, options: SanitizeOptions = {}): string {
  const clean = sanitizeHtml(html, options.allowImages ? WITH_IMAGES : WITHOUT_IMAGES);
  return clean.replace(EMPTY_PARAGRAPHS, "<p></p>").trim();
}

export interface RichTextBodyOptions extends SanitizeOptions {
  /** Keep a value that is empty after cleaning instead of rejecting it. */
  allowEmpty?: boolean;
}

const hasContent = (clean: string) => clean.replace(/<[^>]*>/g, "").trim() !== "" || /<img\b/i.test(clean);

/** Zod string for a rich-text field: length-capped, cleaned, and (unless `allowEmpty`) rejected when nothing is left. */
export const richTextBody = (max: number, opts: RichTextBodyOptions = {}) => {
  const { allowEmpty, ...sanitizeOptions } = opts;
  const cleaned = z.string().max(max).transform((v) => sanitizeRichText(v, sanitizeOptions));
  return allowEmpty ? cleaned : cleaned.refine(hasContent, "Content is empty after removing unsupported formatting");
};
