import { z } from "zod";
import { richTextBody } from "../../shared/rich-text";

export const homepageFaqsSchema = z
  .array(
    z.object({
      q: z.string().trim().min(1).max(300),
      a: richTextBody(20_000)
    })
  )
  .max(50);
