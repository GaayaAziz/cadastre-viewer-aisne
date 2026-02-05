import { MapContainer, TileLayer, GeoJSON, Popup } from 'react-leaflet';
import { useCallback, useMemo, useState } from 'react';
import BboxLoader from './BboxLoader';
import StatsPanel from './StatsPanel';
import ParcelPopup from './Parcelpopup';
import type { OwnerInfo } from '../Types';
import { apiUrl } from '../config/api';

export default function MapView() {
  const [geojson, setGeojson] = useState<any>(null);
  const [currentBbox, setCurrentBbox] = useState<string | null>(null);

  // Parcelle sélectionnée (propriétés + position click) pour afficher un Popup Leaflet.
  const [selected, setSelected] = useState<{ props: any; latlng: any } | null>(null);

  // Informations propriétaire (MAJIC + enrichissement SIREN optionnel)
  const [owner, setOwner] = useState<OwnerInfo | null>(null);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const featureCount = geojson?.features?.length ?? 0;

  // Style uniforme appliqué au layer GeoJSON (parcelles)
  const geoStyle = useMemo(
    () => ({ weight: 2, opacity: 1, fillOpacity: 0.15, color: '#3388ff' }),
    [],
  );

  /**
   * Récupération du propriétaire à partir de l'IDU d'une parcelle.
   *
   * Backend:
   * - GET /majic/owner?idu=...&enrich=true
   *
   * Fonctionnalité:
   * - Données MAJIC (personnes morales) via Opendatasoft (MAJIC)
   * - Enrichissement bonus via API SIRENE (INSEE) et fallback éventuel
   */
  const fetchOwner = useCallback(async (idu: string) => {
    setOwner(null);
    setOwnerError(null);
    setOwnerLoading(true);

    try {
      const url = apiUrl(`/majic/owner?idu=${encodeURIComponent(idu)}&enrich=true`);
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setOwner(await res.json());
    } catch (e: any) {
      setOwnerError(e?.message ?? 'Erreur');
    } finally {
      setOwnerLoading(false);
    }
  }, []);

  /**
   * Handler click sur une parcelle GeoJSON:
   * - ouvre un popup à la position cliquée
   * - déclenche le chargement du propriétaire via l'IDU (si présent)
   */
  const handleParcelClick = useCallback(
    (e: any) => {
      const props = e?.layer?.feature?.properties;
      const latlng = e?.latlng;
      if (!props || !latlng) return;

      setSelected({ props, latlng });

      const idu = props?.idu;
      if (idu) {
        fetchOwner(String(idu));
      } else {
        setOwner(null);
        setOwnerError('IDU introuvable');
      }
    },
    [fetchOwner],
  );

  // Nettoyage de l'état propriétaire lorsque le popup est fermé
  const handlePopupClose = useCallback(() => {
    setSelected(null);
    setOwner(null);
    setOwnerError(null);
    setOwnerLoading(false);
  }, []);

  return (
    <div style={{ height: '100vh', width: '100vw', position: 'relative' }}>
      {/* Overlay UI: infos rapides sur le nombre de parcelles chargées */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 9999,
          background: 'white',
          padding: '8px 12px',
          borderRadius: 8,
          fontFamily: 'system-ui',
          fontSize: 12,
          boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 4 }}>🗺️ Cadastre Viewer</div>
        <div style={{ fontSize: 11, color: '#666' }}>
          Parcelles: <b>{featureCount}</b> / 1500
        </div>
      </div>

      {/* Panneau de stats lié à la bbox courante (mise à jour via BboxLoader) */}
      <StatsPanel bbox={currentBbox} />

      {/* Carte interactive (Leaflet) avec fond OpenStreetMap */}
      <MapContainer center={[49.45, 3.6]} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Loader bbox-driven: fetch parcelles à chaque move/zoom et remonte bbox courante */}
        <BboxLoader onData={setGeojson} onBboxChange={setCurrentBbox} />

        {geojson && (
          <GeoJSON
            key={JSON.stringify(geojson)}
            data={geojson}
            style={() => geoStyle}
            eventHandlers={{ click: handleParcelClick }}
          />
        )}

        {selected && (
          <Popup position={selected.latlng} eventHandlers={{ remove: handlePopupClose }}>
            <ParcelPopup
              parcelProps={selected.props}
              owner={owner}
              ownerLoading={ownerLoading}
              ownerError={ownerError}
            />
          </Popup>
        )}
      </MapContainer>
    </div>
  );
}
