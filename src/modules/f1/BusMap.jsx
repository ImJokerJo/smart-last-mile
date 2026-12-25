import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

// Leaflet guesses its image paths from the CSS, which breaks once Vite renames the files.
const icon = L.icon({ ...L.Icon.Default.prototype.options, iconUrl, iconRetinaUrl, shadowUrl })

// Render only when there is at least one bus. label(bus) must be unique per bus.
export default function BusMap({ buses, route, label }) {
  const box = useRef(null)
  const map = useRef(null)
  const markers = useRef(null) // label -> marker

  useEffect(() => {
    // With zoom animation on, leaving the page in mid-zoom makes Leaflet throw after the map is removed.
    map.current = L.map(box.current, { zoomAnimation: false })
    markers.current = new Map()
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map.current)
    return () => map.current.remove()
  }, [])

  // Only when the map opens or the route changes, so updates do not undo the user's panning.
  useEffect(() => {
    map.current.fitBounds(buses.map((b) => [b.VP_Latitude, b.VP_Longitude]), { maxZoom: 15, padding: [50, 50], animate: false })
  }, [route])

  useEffect(() => {
    const old = markers.current
    markers.current = new Map(buses.map((b) => {
      const name = label(b), at = [b.VP_Latitude, b.VP_Longitude]
      const marker = old.get(name)?.setLatLng(at) ?? addMarker(map.current, name, at)
      old.delete(name)
      return [name, marker]
    }))
    old.forEach((marker) => marker.remove())
  }, [buses])

  // isolation keeps Leaflet's high z-index values inside the map.
  return <div ref={box} role="region" aria-label="Map of live buses. The list below has the same information."
    style={{ height: 320, isolation: 'isolate' }} />
}

function addMarker(map, name, at) {
  const text = document.createElement('span') // Leaflet reads a plain string as HTML
  text.textContent = name
  // autoPan would pull the map back to an open popup at every update.
  return L.marker(at, { icon, alt: name }).bindPopup(text, { autoPan: false }).addTo(map)
}
