import { useEffect, useState } from 'react';
import { apiUrl } from '../config/api';

type Stats = {
  total_parcelles: number;
  total_surface_m2: number;
  par_commune: Array<{
    nom_commune: string;
    nb_parcelles: number;
    surface_m2: number;
  }>;
};

type StatsPanelProps = {
  bbox: string | null;
};

/**
 * Panneau de statistiques lié à la zone visible de la carte.
 *
 * Source des données:
 * - Backend NestJS: GET /parcelles/stats?bbox=minLon,minLat,maxLon,maxLat
 * - Les statistiques sont calculées côté PostGIS (agrégations SQL) dans la bbox courante.
 *
 * Comportement:
 * - Déclenche un fetch à chaque changement de bbox (déplacement/zoom)
 * - Debounce (500ms) pour éviter de surcharger l'API lors des mouvements rapides.
 */
export default function StatsPanel({ bbox }: StatsPanelProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bbox) return;

    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await fetch(apiUrl(`/parcelles/stats?bbox=${bbox}`));
        const data = await res.json();
        setStats(data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    // Debounce pour ne pas surcharger l'API pendant les déplacements / zooms rapides
    const timer = setTimeout(fetchStats, 500);
    return () => clearTimeout(timer);
  }, [bbox]);

  if (loading || !stats) {
    return (
      <div
        style={{
          position: 'absolute',
          top: 80,
          left: 12,
          zIndex: 1000,
          background: 'white',
          padding: 16,
          borderRadius: 8,
          boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
          width: 280,
          fontFamily: 'system-ui',
        }}
      >
        <div style={{ textAlign: 'center', color: '#666', fontSize: 13 }}>
          {loading ? '⏳ Chargement...' : '🗺️ Déplacez la carte'}
        </div>
      </div>
    );
  }

  /**
   * Formatage surface:
   * - m² < 10 000 : affichage en m²
   * - >= 10 000 : affichage en hectares
   * - >= 1 000 000 : affichage en km²
   */
  const formatSurface = (m2: number) => {
    if (m2 >= 1_000_000) return `${(m2 / 1_000_000).toFixed(2)} km²`;
    if (m2 >= 10_000) return `${(m2 / 10_000).toFixed(2)} ha`;
    return `${m2.toLocaleString('fr-FR')} m²`;
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 80,
        left: 12,
        zIndex: 1000,
        background: 'white',
        padding: 16,
        borderRadius: 8,
        boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
        width: 280,
        maxHeight: 'calc(100vh - 100px)',
        overflow: 'auto',
        fontFamily: 'system-ui',
        fontSize: 13,
      }}
    >
      {/* En-tête */}
      <div style={{ marginBottom: 16, paddingBottom: 12, borderBottom: '2px solid #e0e0e0' }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#333', marginBottom: 6 }}>
          📊 Statistiques Zone
        </div>

        {/* Métriques principales */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginTop: 10,
          }}
        >
          <div
            style={{
              background: '#f5f5f5',
              padding: 10,
              borderRadius: 6,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: '#2196f3' }}>
              {stats.total_parcelles.toLocaleString('fr-FR')}
            </div>
            <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>parcelles</div>
          </div>

          <div
            style={{
              background: '#f5f5f5',
              padding: 10,
              borderRadius: 6,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#4caf50' }}>
              {formatSurface(stats.total_surface_m2)}
            </div>
            <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>surface totale</div>
          </div>
        </div>
      </div>

      {/* Répartition par commune (Top 10) */}
      {stats.par_commune && stats.par_commune.length > 0 && (
        <div>
          <div style={{ fontWeight: 600, marginBottom: 10, color: '#555', fontSize: 13 }}>
            🗺️ Répartition par Commune
          </div>

          <div style={{ fontSize: 12 }}>
            {stats.par_commune.slice(0, 10).map((c, idx) => (
              <div
                key={c.nom_commune}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  background: idx % 2 === 0 ? '#fafafa' : 'white',
                  borderRadius: 4,
                  marginBottom: 2,
                  transition: 'background 0.2s',
                }}
              >
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div
                    style={{
                      fontWeight: 500,
                      color: '#333',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.nom_commune}
                  </div>
                  <div style={{ fontSize: 10, color: '#999', marginTop: 2 }}>
                    {formatSurface(c.surface_m2)}
                  </div>
                </div>

                <div
                  style={{
                    marginLeft: 12,
                    padding: '4px 10px',
                    background: '#2196f3',
                    color: 'white',
                    borderRadius: 12,
                    fontWeight: 600,
                    fontSize: 11,
                  }}
                >
                  {c.nb_parcelles}
                </div>
              </div>
            ))}
          </div>

          {stats.par_commune.length > 10 && (
            <div
              style={{
                fontSize: 11,
                color: '#999',
                marginTop: 10,
                textAlign: 'center',
                fontStyle: 'italic',
              }}
            >
              + {stats.par_commune.length - 10} autres communes
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div
        style={{
          marginTop: 16,
          paddingTop: 12,
          borderTop: '1px solid #e0e0e0',
          fontSize: 10,
          color: '#999',
          textAlign: 'center',
        }}
      >
        📡 Cadastre • Dept. 02 (Aisne)
      </div>
    </div>
  );
}
