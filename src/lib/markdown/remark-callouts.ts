import type { Root } from "mdast";
import type {
  ContainerDirective,
  LeafDirective,
  TextDirective,
} from "mdast-util-directive";
import { visit } from "unist-util-visit";

export const CALLOUT_TYPES = ["note", "tip", "warning"] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

const isCallout = (name: string): name is CalloutType =>
  (CALLOUT_TYPES as readonly string[]).includes(name);

function phraseOf(directive: TextDirective) {
  let phrase = "";
  visit(directive, "text", (node) => {
    phrase += node.value;
  });
  return phrase;
}

/**
 * `:::note`, `:::tip`, `:::warning` become `<aside data-callout="…">`.
 * Any other directive is not part of the content format (CONTENT-FORMAT-SHARED.md, section 5):
 * a container keeps its content as a plain block, and `:text` / `::leaf` go back to the
 * text the author wrote, so a colon in prose ("ответ:да") never swallows words.
 */
export function remarkCallouts() {
  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      if (node.type === "containerDirective") {
        const directive = node as ContainerDirective;
        directive.data = isCallout(directive.name)
          ? { hName: "aside", hProperties: { dataCallout: directive.name } }
          : { hName: "div" };
        return;
      }
      if (
        (node.type === "textDirective" || node.type === "leafDirective") &&
        parent &&
        index !== undefined
      ) {
        const directive = node as TextDirective | LeafDirective;
        // `:say[Hello]` is an English phrase that is read aloud.
        if (
          directive.type === "textDirective" &&
          directive.name === "say" &&
          directive.children.length > 0
        ) {
          directive.data = {
            hName: "span",
            hProperties: { dataSay: phraseOf(directive) },
          };
          return;
        }
        const marker = directive.type === "textDirective" ? ":" : "::";
        const text = {
          type: "text" as const,
          value: `${marker}${directive.name}`,
        };
        parent.children.splice(
          index,
          1,
          text,
          ...(directive.children as typeof parent.children),
        );
      }
    });
  };
}
