import { useEffect, useRef, useState } from "react";

let sdkPromise;

function loadMapSdk() {
  const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;

  if (!clientId) {
    return Promise.reject(new Error("네이버 지도 Client ID를 설정해 주세요."));
  }
  if (window.naver?.maps?.Map) {
    return Promise.resolve(window.naver.maps);
  }

  sdkPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`;
    script.async = true;

    function fail() {
      script.remove();
      sdkPromise = undefined;
      reject(new Error("네이버 지도를 불러오지 못했어요. Client ID와 웹 서비스 URL을 확인해 주세요."));
    }

    script.onload = () => {
      const maps = window.naver?.maps;
      if (maps?.Map) resolve(maps);
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  });

  return sdkPromise;
}

export default function NaverMeetingMap({ locations, destination }) {
  const mapElement = useRef(null);
  const [instance, setInstance] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let map;

    loadMapSdk()
      .then((maps) => {
        if (cancelled) return;

        map = new maps.Map(mapElement.current, {
          center: new maps.LatLng(37.5665, 126.978),
          zoom: 12,
          zoomControl: true,
        });
        setInstance({ maps, map });
      })
      .catch((cause) => {
        if (!cancelled) setError(cause.message);
      });

    return () => {
      cancelled = true;
      map?.destroy();
    };
  }, []);

  useEffect(() => {
    if (!instance) return;

    const { maps, map } = instance;
    const points = destination ? [...locations, destination] : locations;
    const positions = points.map(
      (point) => new maps.LatLng(point.latitude, point.longitude),
    );
    const markers = positions.map(
      (position, index) =>
        new maps.Marker({
          map,
          position,
          title: points[index].place_name,
        }),
    );

    if (positions.length === 1) {
      map.setCenter(positions[0]);
      map.setZoom(15);
    } else if (positions.length > 1) {
      const bounds = new maps.LatLngBounds(positions[0], positions[0]);
      positions.slice(1).forEach((position) => bounds.extend(position));
      map.fitBounds(bounds);
      if (map.getZoom() > 15) map.setZoom(15);
    }

    return () => markers.forEach((marker) => marker.setMap(null));
  }, [instance, locations, destination]);

  return (
    <div className="large-map">
      <div
        ref={mapElement}
        style={{ width: "100%", height: "100%" }}
        aria-label="네이버 지도"
      />
      {error && <p className="map-disclaimer" role="alert">{error}</p>}
    </div>
  );
}