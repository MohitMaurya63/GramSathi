import React, { useState, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, DirectionsRenderer, InfoWindow } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '100%'
};

// Default center if no location provided (e.g., India center)
const defaultCenter = {
  lat: 20.5937,
  lng: 78.9629
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  styles: [
    {
      featureType: "poi",
      elementType: "labels",
      stylers: [{ visibility: "off" }]
    }
  ]
};

const HAS_GOOGLE_MAPS_KEY = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

const OsmFallbackMap = ({ center, markers, className }) => {
  const lat = Number(center?.lat) || defaultCenter.lat;
  const lng = Number(center?.lng) || defaultCenter.lng;
  const delta = 0.08;
  const bbox = `${(lng - delta).toFixed(4)},${(lat - delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat + delta).toFixed(4)}`;
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div className={`relative bg-muted ${className}`}>
      <iframe
        title="Service Location Map"
        src={osmUrl}
        className="w-full h-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        {markers.length > 0 && (
          <span className="px-2.5 py-1 rounded-lg bg-card/95 backdrop-blur-xs border border-border text-[11px] font-bold text-foreground shadow-sm">
            {markers.length} {markers.length === 1 ? 'Provider' : 'Providers'}
          </span>
        )}
        <a
          href={externalUrl}
          target="_blank"
          rel="noreferrer"
          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition-colors"
        >
          Open Map ↗
        </a>
      </div>
    </div>
  );
};

const GoogleMapViewer = ({
  center = defaultCenter,
  zoom = 12,
  markers = [],
  directionsRoute = null,
  className = "w-full h-[400px] rounded-xl overflow-hidden border border-border"
}) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  });

  const [map, setMap] = useState(null);
  const [activeMarker, setActiveMarker] = useState(null);

  const onLoad = useCallback(function callback(map) {
    if (markers.length > 0 && !directionsRoute) {
      const bounds = new window.google.maps.LatLngBounds();
      bounds.extend(new window.google.maps.LatLng(center.lat, center.lng));
      markers.forEach(m => {
        bounds.extend(new window.google.maps.LatLng(m.lat, m.lng));
      });
      // Add padding
      map.fitBounds(bounds, 50);
    }
    setMap(map);
  }, [markers, center, directionsRoute]);

  const onUnmount = useCallback(function callback(map) {
    setMap(null);
  }, []);

  if (!isLoaded) {
    return (
      <div className={`${className} flex items-center justify-center bg-muted/50`}>
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary/20 border-t-primary"></div>
      </div>
    );
  }

  // If no API key is provided, show a warning watermark or overlay
  if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
    console.warn("Google Maps API Key is missing. Map may render with 'Development Purposes Only' watermark or fail to load.");
  }

  return (
    <div className={className}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={zoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={mapOptions}
      >
        {/* Render Customer / Center Marker */}
        {!directionsRoute && (
          <Marker 
            position={center} 
            icon={{
              url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
            }}
            title="Your Location"
          />
        )}

        {/* Render Provider Markers */}
        {!directionsRoute && markers.map((marker) => (
          <Marker
            key={marker.id}
            position={{ lat: marker.lat, lng: marker.lng }}
            title={marker.title}
            icon={marker.icon || 'http://maps.google.com/mapfiles/ms/icons/red-dot.png'}
            onClick={() => {
              setActiveMarker(marker);
              if (marker.onClick) marker.onClick();
            }}
          >
            {activeMarker?.id === marker.id && marker.infoWindowContent && (
              <InfoWindow onCloseClick={() => setActiveMarker(null)}>
                <div className="p-1 max-w-[200px]">
                  {marker.infoWindowContent}
                </div>
              </InfoWindow>
            )}
          </Marker>
        ))}

        {/* Render Directions */}
        {directionsRoute && (
          <DirectionsRenderer 
            directions={directionsRoute}
            options={{
              suppressMarkers: false,
              polylineOptions: { strokeColor: '#10b981', strokeWeight: 5 }
            }}
          />
        )}
      </GoogleMap>
    </div>
  );
};

const MapViewer = (props) => {
  if (!HAS_GOOGLE_MAPS_KEY) {
    return <OsmFallbackMap {...props} />;
  }
  return <GoogleMapViewer {...props} />;
};

export default MapViewer;
