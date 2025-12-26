import { httpGet } from "./http";
import type { ActionBlueprintGraph } from "../types/graph";

const BASE = import.meta.env.VITE_API_BASE_URL;

// Backend accepts dummy values because it uses regex
const GRAPH_PATH = "/api/v1/test/actions/blueprints/test/graph";

export async function getGraph(): Promise<ActionBlueprintGraph> {
  return httpGet<ActionBlueprintGraph>(`${BASE}${GRAPH_PATH}`);
}
