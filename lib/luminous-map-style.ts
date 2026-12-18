export function applyLuminousRoyalBlueMapStyle(map: any) {
  try {
    map.setProjection?.({ type: 'globe' });
  } catch {}

  try {
    map.setSky?.({
      'sky-color': '#061B42',
      'horizon-color': '#1E6CEB',
      'fog-color': '#08265C',
      'atmosphere-blend': 0.85,
    });
  } catch {}

  try {
    const layers = map.getStyle?.()?.layers || [];
    for (const layer of layers) {
      const id = String(layer.id || '').toLowerCase();
      if (layer.type === 'background') {
        map.setPaintProperty(layer.id, 'background-color', '#082354');
      } else if (layer.type === 'fill') {
        if (id.includes('water')) {
          map.setPaintProperty(layer.id, 'fill-color', '#0E4499');
        } else if (
          id.includes('land') ||
          id.includes('earth') ||
          id.includes('park') ||
          id.includes('urban') ||
          id.includes('residential') ||
          id.includes('industrial')
        ) {
          map.setPaintProperty(layer.id, 'fill-color', '#072250');
        } else if (id.includes('building')) {
          map.setPaintProperty(layer.id, 'fill-color', '#113A80');
        }
      } else if (layer.type === 'line') {
        if (id.includes('boundary') || id.includes('admin')) {
          map.setPaintProperty(layer.id, 'line-color', '#38BDF8');
          map.setPaintProperty(layer.id, 'line-opacity', 0.36);
        } else if (id.includes('waterway')) {
          map.setPaintProperty(layer.id, 'line-color', '#0EA5E9');
        } else if (id.includes('road') || id.includes('transportation')) {
          map.setPaintProperty(layer.id, 'line-color', '#1D4ED8');
          map.setPaintProperty(layer.id, 'line-opacity', 0.35);
        }
      } else if (layer.type === 'symbol') {
        try {
          map.setPaintProperty(layer.id, 'text-color', '#E0F2FE');
          map.setPaintProperty(layer.id, 'text-halo-color', '#061A3E');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.4);
        } catch {}
      }
    }
  } catch {}
}
