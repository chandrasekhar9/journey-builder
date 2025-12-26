import { useEffect, useState } from "react";
import { getGraph } from "./api/getGraph";
import type {
  ActionBlueprintGraph,
  GraphNode,
  FormDefinition,
} from "./types/graph";

type PrefillSource = {
  formId: string;
  fieldKey: string;
};

export default function App() {
  const [graph, setGraph] = useState<ActionBlueprintGraph | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPrefillOpen, setIsPrefillOpen] = useState(false);
  const [prefillSourceNodeId, setPrefillSourceNodeId] = useState<string | null>(null);
  const [prefillSourceField, setPrefillSourceField] = useState<string | null>(null);

  const [prefillMappings, setPrefillMappings] = useState<
  Record<string, { sourceFormId: string; sourceField: string }>
>({});

  // Prefill modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalFieldKey, setModalFieldKey] = useState<string | null>(null);
  const [selectedPrefillSource, setSelectedPrefillSource] =
    useState<PrefillSource | null>(null);

  // Saved prefill mappings
  const [prefillMap, setPrefillMap] = useState<
    Record<string, PrefillSource>
  >({});

  // Load graph
  useEffect(() => {
    getGraph()
      .then(setGraph)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <div style={{ padding: 20 }}>Error: {error}</div>;
  }

  if (!graph) {
    return <div style={{ padding: 20 }}>Loading graph...</div>;
  }

  const selectedForm: FormDefinition | undefined = graph.forms.find(
    (f) => f.id === selectedNode?.data.component_id
  );

  // Dependency calculations
  const incomingEdges =
  graph?.edges.filter((e) => e.target === selectedNode?.id) ?? [];

const outgoingEdges =
  graph?.edges.filter((e) => e.source === selectedNode?.id) ?? [];

const dependsOnForms = incomingEdges
  .map((e) => graph?.nodes.find((n) => n.id === e.source))
  .filter(Boolean);

const usedByForms = outgoingEdges
  .map((e) => graph?.nodes.find((n) => n.id === e.target))
  .filter(Boolean);

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      {/* LEFT PANEL */}
      <div
        style={{
          width: 280,
          borderRight: "1px solid #ccc",
          padding: 12,
        }}
      >
        <h3>Forms</h3>
        {graph.nodes.map((node) => (
          <div
            key={node.id}
            onClick={() => {
              setSelectedNode(node);
              setSelectedField(null);
            }}
            style={{
              padding: 8,
              cursor: "pointer",
              background:
                selectedNode?.id === node.id ? "#e0e0e0" : "transparent",
            }}
          >
            {node.data.name}
          </div>
        ))}
      </div>

      {/* RIGHT PANEL */}
      <div style={{ flex: 1, padding: 20 }}>
        {selectedNode && selectedForm ? (
          <>
            <h2>{selectedNode.data.name}</h2>

            <h3>Fields</h3>

            {selectedField && (
              <p>
                <strong>Selected field:</strong> {selectedField}
              </p>
            )}

            <ul>
              {Object.entries(
                selectedForm.field_schema.properties
              ).map(([fieldKey, fieldDef]) => (
                <li
                  key={fieldKey}
                  onClick={() => {
                    setSelectedField(fieldKey);
                    setModalFieldKey(fieldKey);
                    setIsModalOpen(true);
                    setSelectedPrefillSource(null);
                  }}
                  style={{
                    marginBottom: 8,
                    cursor: "pointer",
                    padding: 6,
                    background:
                      selectedField === fieldKey ? "#eef" : "transparent",
                  }}
                >
                  <strong>{fieldKey}</strong>
                  <div style={{ fontSize: 12, color: "#555" }}>
                    type: {fieldDef.type}
                    {"avantos_type" in fieldDef
                      ? ` | avantos_type: ${fieldDef.avantos_type}`
                      : ""}
                  </div>

                  {prefillMap[fieldKey] && (
                    <div style={{ fontSize: 12, color: "#0074d9" }}>
                      Prefilled from{" "}
                      {
                        graph.nodes.find(
                          (n) =>
                            n.data.component_id ===
                            prefillMap[fieldKey].formId
                        )?.data.name
                      }{" "}
                      → {prefillMap[fieldKey].fieldKey}
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <h3>Depends on</h3>
            {dependsOnForms.length === 0 ? (
              <p>None</p>
            ) : (
              <ul>
                {dependsOnForms.map((n) => (
                  <li key={n.id}>{n.data.name}</li>
                ))}
              </ul>
            )}

            <h3>Used by</h3>
            {usedByForms.length === 0 ? (
              <p>None</p>
            ) : (
              <ul>
                {usedByForms.map((n) => (
                  <li key={n.id}>{n.data.name}</li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p>Select a form from the left</p>
        )}
      </div>
      {isPrefillOpen && (
  <div style={{ padding: 20, border: "1px solid #ccc", marginTop: 20 }}>
    Prefill modal open
    <button onClick={() => setIsPrefillOpen(false)}>Close</button>
  </div>
)}


      {/* PREFILL MODAL */}
      {isModalOpen && modalFieldKey && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 20,
              width: 500,
              maxHeight: "70vh",
              overflow: "auto",
              borderRadius: 6,
            }}
          >
            <h3>Prefill “{modalFieldKey}” from</h3>

            {dependsOnForms.length === 0 && (
              <p>No upstream forms available</p>
            )}

            {dependsOnForms.map((formNode) => {
              const form = graph.forms.find(
                (f) => f.id === formNode.data.component_id
              );
              if (!form) return null;

              return (
                <div key={form.id} style={{ marginBottom: 12 }}>
                  <strong>{formNode.data.name}</strong>
                  <ul>
                    {Object.keys(
                      form.field_schema.properties
                    ).map((fieldKey) => (
                      <li
                        key={fieldKey}
                        onClick={() =>
                          setSelectedPrefillSource({
                            formId: form.id,
                            fieldKey,
                          })
                        }
                        style={{
                          cursor: "pointer",
                          padding: 4,
                          background:
                            selectedPrefillSource?.formId === form.id &&
                            selectedPrefillSource?.fieldKey === fieldKey
                              ? "#def"
                              : "transparent",
                        }}
                      >
                        {fieldKey}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            <div style={{ marginTop: 16 }}>
              <button
                disabled={!selectedPrefillSource}
                onClick={() => {
                  if (!selectedPrefillSource || !modalFieldKey) return;

                  setPrefillMap((prev) => ({
                    ...prev,
                    [modalFieldKey]: selectedPrefillSource,
                  }));

                  setIsModalOpen(false);
                }}
              >
                Save
              </button>

              <button
                style={{ marginLeft: 8 }}
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
