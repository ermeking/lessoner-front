import { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import { CALLOUT_TYPES } from "./remark-callouts";

// Only what CONTENT-FORMAT-SHARED.md, section 5, allows: GFM, code with a language class,
// callouts, images. Raw HTML never reaches this point (remark-rehype drops it), and
// anything else that slips through is stripped here.
export const sanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  // Heading ids are added later by rehype-slug; no user-content- prefix is needed.
  clobberPrefix: "",
  tagNames: [...(defaultSchema.tagNames ?? []), "aside"],
  attributes: {
    ...defaultSchema.attributes,
    aside: [["dataCallout", ...CALLOUT_TYPES]],
    span: ["dataSay"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};
