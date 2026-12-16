import { useEffect } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { CATEGORY_LABEL, noiseColor, toNumber } from '../lib/format'

function Recenter({ center }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, Math.max(map.getZoom(), 14), { duration: 0.8 })
  }, [center, map])
  return null
}

function ClickPicker({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active) onPick?.([e.latlng.lat, e.latlng.lng])
    },
  })
  return null
}

/**
 * Penanda berwarna sesuai rata-rata kebisingan: hijau tenang, kuning sedang,
 * terakota bising, abu belum ada data.
 * Mode pilih lokasi (pickMode): klik peta untuk menaruh penanda usulan zona baru.
 */
export default function ZoneMap({ zones, center, selectedId, onSelect, userPosition, pickMode = false, pick = null, onPick }) {
  return (
    <MapContainer
      center={center}
      zoom={14}
      scrollWheelZoom
      className="h-full w-full rounded-2xl"
      style={pickMode ? { cursor: 'crosshair' } : undefined}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Recenter center={center} />
      <ClickPicker active={pickMode} onPick={onPick} />

      {userPosition && (
        <CircleMarker
          center={userPosition}
          radius={7}
          pathOptions={{ color: '#2b2a33', fillColor: '#ffffff', fillOpacity: 1, weight: 3 }}
        >
          <Popup>Lokasimu</Popup>
        </CircleMarker>
      )}

      {zones.map((zone) => {
        const color = noiseColor(toNumber(zone.avg_noise))
        const selected = zone.id === selectedId
        return (
          <CircleMarker
            key={zone.id}
            center={[zone.latitude, zone.longitude]}
            radius={selected ? 14 : 10}
            pathOptions={{ color: selected ? '#2b2a33' : '#ffffff', weight: selected ? 3 : 2, fillColor: color, fillOpacity: 0.95 }}
            eventHandlers={{ click: () => onSelect?.(zone.id) }}
          >
            <Popup>
              <strong>{zone.name}</strong>
              <br />
              {CATEGORY_LABEL[zone.category] || zone.category}
              <br />
              <Link to={`/zones/${zone.id}`}>Lihat detail</Link>
            </Popup>
          </CircleMarker>
        )
      })}

      {pick && (
        <CircleMarker
          center={pick}
          radius={12}
          pathOptions={{ color: '#b9691f', weight: 3, dashArray: '4 4', fillColor: '#e9a35b', fillOpacity: 0.5 }}
        />
      )}
    </MapContainer>
  )
}
