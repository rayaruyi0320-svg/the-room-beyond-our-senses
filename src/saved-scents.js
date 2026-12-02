// Display version: apply existing calibration without creating any editor UI.
export function loadSavedScentLayers(scents, sources) {
  try {
    const saved = JSON.parse(localStorage.getItem('room-scent-anchors-v1') || '{}');
    for (const source of sources) {
      if (saved?.[source.id]) scents.configure(source.id, saved[source.id]);
    }
  } catch (error) {
    console.warn('Could not restore saved scent layers; using project defaults.', error);
  }
}
