// This represents the full API response
export type ActionBlueprintGraph = {
  id: string;
  name: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  forms: FormDefinition[];
};

// Each node in the DAG (each form in the flow)
export type GraphNode = {
  id: string;
  type: "form";
  data: {
    id: string;
    component_key: string;
    component_type: "form";
    component_id: string;
    name: string;
    prerequisites: string[];
  };
};

// Dependency between forms
export type GraphEdge = {
  source: string;
  target: string;
};

// Actual form definition (fields live here)
export type FormDefinition = {
  id: string;
  name: string;
  field_schema: {
    properties: Record<string, FieldSchema>;
    required?: string[];
  };
};

// Individual field schema
export type FieldSchema = {
  avantos_type: string;
  title?: string;
  type: string;
};
