import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { divIcon, latLngBounds, type Marker as LeafletMarker } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import type { Station } from '../lib/types';
import 'leaflet/dist/leaflet.css';
import './StationMap.css';

interface Props {
  stations: Station[];
  selectedDiva: string;
  favorites: string[];
  onSelect: (diva: string) => void;
  onToggleFavorite: (diva: string) => void;
}

const icon = divIcon({
  className: 'station-pin',
  iconSize: [24, 24],
  popupAnchor: [0, -12],
});

type PinProps = Pick<Props, 'onSelect' | 'onToggleFavorite'> & {
  station: Station;
  selected: boolean;
  favorite: boolean;
};

const StationPin = memo(function StationPin({
  station,
  selected,
  favorite,
  onSelect,
  onToggleFavorite,
}: PinProps) {
  const marker = useRef<LeafletMarker>(null);
  const position = useMemo<[number, number]>(() => [station.lat, station.lon], [station]);
  const label = `${station.name} · ${station.lines.join(', ')}`;

  // Leaflet erzeugt das fokussierbare Element außerhalb des React-Baums.
  useEffect(() => {
    const pin = marker.current?.getElement();
    if (!pin) return;
    pin.setAttribute('aria-label', label);
    pin.setAttribute('aria-current', String(selected));
    pin.dataset.label = label;
    pin.classList.toggle('is-favorite', favorite);

    const sector = 100 / station.lines.length;
    const colors = station.lines.map((line, i) =>
      `var(--${line}) ${i * sector}% ${(i + 1) * sector}%`
    );
    pin.style.setProperty('--pin-colors', `conic-gradient(${colors.join(', ')})`);
  }, [favorite, label, selected, station]);

  return (
    <Marker
      ref={marker}
      icon={icon}
      position={position}
      zIndexOffset={selected ? 1000 : favorite ? 500 : 0}
      eventHandlers={{
        click: () => onSelect(station.diva),
        keydown: (event) => {
          const { key } = event.originalEvent;
          if (key === 'Enter' || key === ' ') {
            event.originalEvent.preventDefault();
            onSelect(station.diva);
            marker.current?.openPopup();
          }
        },
      }}
    >
      <Popup minWidth={150} maxWidth={210}>
        <strong>{station.name}</strong>
        <div className="station-lines">
          {station.lines.map((line) => (
            <span key={line} className={`line-dot line-${line}`}>{line}</span>
          ))}
        </div>
        <button
          type="button"
          className="favorite-button"
          aria-pressed={favorite}
          aria-label={`${favorite ? 'Favorit entfernen' : 'Als Favorit merken'}: ${station.name}`}
          onClick={() => onToggleFavorite(station.diva)}
        >
          {favorite ? '★ Gemerkt' : '☆ Merken'}
        </button>
      </Popup>
    </Marker>
  );
});

function FitStations({ stations }: Pick<Props, 'stations'>) {
  const map = useMap();
  const bounds = latLngBounds(stations.map(({ lat, lon }) => [lat, lon]));
  const south = bounds.getSouth();
  const west = bounds.getWest();
  const north = bounds.getNorth();
  const east = bounds.getEast();

  useEffect(() => {
    function resizePins() {
      const size = map.getZoom() < 11 ? 7 : map.getZoom() < 12.5 ? 10 : 16;
      map.getContainer().style.setProperty('--pin-size', `${size}px`);
    }
    map.on('zoomend', resizePins);
    return () => {
      map.off('zoomend', resizePins);
    };
  }, [map]);

  // Das Umsortieren der Favoriten soll den Kartenausschnitt beibehalten.
  useEffect(() => {
    function fit() {
      map.fitBounds([[south, west], [north, east]], {
        padding: [24, 24],
        maxZoom: 15,
        animate: false,
      });
    }
    map.closePopup();
    fit();
    map.on('resize', fit);
    return () => {
      map.off('resize', fit);
    };
  }, [map, south, west, north, east]);

  return null;
}

export default function StationMap({
  stations,
  selectedDiva,
  favorites,
  onSelect,
  onToggleFavorite,
}: Props) {
  const [tileError, setTileError] = useState(false);

  return (
    <div className="station-map" role="region" aria-label="U-Bahn-Karte Wien">
      <a className="map-skip" href="#selected-heading">Karte überspringen</a>
      <MapContainer
        className="station-canvas"
        zoomControl={false}
        zoomAnimation={false}
        zoomSnap={0.25}
        minZoom={9}
        maxZoom={19}
        scrollWheelZoom={false}
      >
        <FitStations stations={stations} />
        <ZoomControl zoomInTitle="Vergrößern" zoomOutTitle="Verkleinern" />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{
            tileerror: () => setTileError(true),
            loading: () => setTileError(false),
          }}
        />
        {stations.map((station) => (
          <StationPin
            key={station.diva}
            station={station}
            selected={selectedDiva === station.diva}
            favorite={favorites.includes(station.diva)}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </MapContainer>
      {tileError && (
        <p role="status">
          Kartenhintergrund nicht vollständig verfügbar. Die Stationsliste bleibt nutzbar.
        </p>
      )}
      <div className="map-caption">
        <span>Stationen: <a href="https://data.wien.gv.at/">Stadt Wien</a> (CC BY 4.0)</span>
        <a href="#selected-heading">Zu den Abfahrten ↓</a>
      </div>
    </div>
  );
}
