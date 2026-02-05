import { useMap } from 'react-leaflet';
import { useCallback, useEffect, useRef } from 'react';
import { apiUrl } from '../config/api';

interface BboxLoaderProps {
  onData: (data: any) => void;
  onBboxChange: (bbox: string) => void;
}

function buildBboxString(map: any) {
  const b = map.getBounds();
  return `${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}`;
}

/**
 * Loader "bbox-driven" pour les parcelles cadastrales.
 *
 * Objectif:
 * - Charger uniquement les parcelles dans la zone visible (bbox Leaflet)
 * - Mettre à jour les données après chaque déplacement/zoom de la carte
 *
 * Backend:
 * - GET /parcelles?bbox=minLon,minLat,maxLon,maxLat&limit=1500
 * - Le backend interroge PostGIS avec ST_MakeEnvelope/ST_Intersects pour filtrer par bbox.
 *
 * Perf:
 * - Debounce (250ms) pour éviter de spammer l'API pendant les interactions rapides.
 */
export default function BboxLoader({ onData, onBboxChange }: BboxLoaderProps) {
  const map = useMap();
  const timerRef = useRef<number | null>(null);

  const fetchData = useCallback(() => {
    const bbox = buildBboxString(map);
    const url = apiUrl(`/parcelles?bbox=${bbox}&limit=1500`);

    onBboxChange(bbox);

    fetch(url, { headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((data) => {
        onData(data);
      })
      .catch((err) => {
        // Erreur réseau / backend indisponible : on log sans bloquer l'UI.
        console.error('Error fetching parcelles:', err);
      });
  }, [map, onData, onBboxChange]);

  const scheduleFetch = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => fetchData(), 250);
  }, [fetchData]);

  // Chargement initial au montage (premier affichage carte)
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Rechargement sur interactions map (move/zoom), avec nettoyage des listeners
  useEffect(() => {
    map.on('moveend', scheduleFetch);
    map.on('zoomend', scheduleFetch);
    return () => {
      map.off('moveend', scheduleFetch);
      map.off('zoomend', scheduleFetch);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [map, scheduleFetch]);

  return null;
}
