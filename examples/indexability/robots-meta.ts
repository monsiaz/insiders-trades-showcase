import { indexability, type PageFacts } from "./indexability";

export function robotsMeta(page: PageFacts): "index, follow" | "noindex, follow" {
  return indexability(page).indexable ? "index, follow" : "noindex, follow";
}
