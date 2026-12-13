import { HTMLElement, Node, NodeType, parse } from "node-html-parser";

type ListItem = { html: string; children: List[] };
type List = { tag: "ul" | "ol"; items: ListItem[] };

const ALIGNMENTS = ["center", "right", "justify", "left"];

function isElement(node: Node): node is HTMLElement {
  return node.nodeType === NodeType.ELEMENT_NODE;
}

function isBlankText(node: Node): boolean {
  return node.nodeType === NodeType.TEXT_NODE && node.rawText.trim() === "";
}

function indentOf(li: HTMLElement): number {
  const match = /(?:^|\s)ql-indent-(\d+)(?:\s|$)/.exec(li.getAttribute("class") ?? "");
  return match ? Number(match[1]) : 0;
}

function renderList(list: List): string {
  const items = list.items
    .map((item) => `<li>${item.html}${item.children.map(renderList).join("")}</li>`)
    .join("");
  return `<${list.tag}>${items}</${list.tag}>`;
}

// Quill keeps every list item in one <ol>; rebuild proper nested ul/ol lists.
function convertQuillList(ol: HTMLElement): string {
  const out: Array<List | string> = [];
  let stack: List[] = [];

  for (const node of ol.childNodes) {
    if (isElement(node) && node.tagName === "LI" && node.hasAttribute("data-list")) {
      node.querySelectorAll("span.ql-ui").forEach((el) => el.remove());
      const tag = node.getAttribute("data-list") === "ordered" ? "ol" : "ul";
      const level = Math.min(indentOf(node), stack.length);
      stack = stack.slice(0, level + 1);

      if (stack.length === level || stack[level].tag !== tag) {
        const list: List = { tag, items: [] };
        if (level === 0) {
          out.push(list);
        } else {
          const parentItems = stack[level - 1].items;
          parentItems[parentItems.length - 1].children.push(list);
        }
        stack[level] = list;
      }
      stack[level].items.push({ html: node.innerHTML, children: [] });
    } else if (isElement(node)) {
      stack = [];
      out.push(node.toString());
    }
  }
  return out.map((part) => (typeof part === "string" ? part : renderList(part))).join("");
}

function cleanAttributes(el: HTMLElement): void {
  const classes = (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
  const align = classes
    .map((c) => /^ql-align-(\w+)$/.exec(c)?.[1])
    .find((a): a is string => !!a && ALIGNMENTS.includes(a));
  const kept = classes.filter((c) => !c.startsWith("ql-"));

  if (kept.length) el.setAttribute("class", kept.join(" "));
  else el.removeAttribute("class");

  if (align && !/text-align/i.test(el.getAttribute("style") ?? "")) {
    el.setAttribute("style", `text-align: ${align}`);
  }
  el.removeAttribute("contenteditable");
  el.removeAttribute("spellcheck");
}

function isEmptyParagraph(node: Node): node is HTMLElement {
  if (!isElement(node) || node.tagName !== "P") return false;
  return node.childNodes.every(
    (child) => isBlankText(child) || (isElement(child) && child.tagName === "BR"),
  );
}

function collapseBlankLines(parent: HTMLElement): void {
  let run: HTMLElement[] = [];
  const flush = () => {
    if (run.length > 1) {
      run[0].replaceWith(parse("<p></p>"));
      run.slice(1).forEach((node) => node.remove());
    }
    run = [];
  };
  for (const node of [...parent.childNodes]) {
    if (isEmptyParagraph(node)) run.push(node);
    else if (!isBlankText(node)) flush();
  }
  flush();
}

export function convertQuillHtml(html: string): string {
  const root = parse(html, { blockTextElements: { script: true, noscript: true, style: true } });

  for (const ol of root.querySelectorAll("ol")) {
    if (ol.childNodes.some((n) => isElement(n) && n.tagName === "LI" && n.hasAttribute("data-list"))) {
      ol.replaceWith(parse(convertQuillList(ol)));
    }
  }

  root.querySelectorAll("span.ql-ui").forEach((el) => el.remove());

  for (const pre of root.querySelectorAll("pre.ql-syntax")) {
    pre.replaceWith(parse(`<pre><code>${pre.innerHTML}</code></pre>`));
  }

  for (const el of root.querySelectorAll("*")) cleanAttributes(el);

  collapseBlankLines(root);
  root.querySelectorAll("*").forEach(collapseBlankLines);

  return root.toString();
}
