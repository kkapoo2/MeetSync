import { useEffect, useRef, useState } from "react";

const NEIGHBORHOOD_ZOOM = 15;
const styleId = import.meta.env.VITE_NAVER_MAP_STYLE_ID?.trim();

let sdkPromise;

function loadMapSdk() {
  const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;

  if (!clientId) {
    return Promise.reject(new Error("네이버 지도 Client ID를 설정해 주세요."));
  }

  sdkPromise ??= new Promise((resolve, reject) => {
    const callbackName = "initMeetSyncNaverMaps";
    const script = document.createElement("script");
    const params = new URLSearchParams({
      ncpKeyId: clientId,
      callback: callbackName,
    });

    if (styleId) {
      params.set("submodules", "gl");
    }

    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?${params}`;
    script.async = true;

    function fail() {
      delete window[callbackName];
      script.remove();
      sdkPromise = undefined;
      reject(new Error("네이버 지도를 불러오지 못했어요."));
    }

    window[callbackName] = () => {
      const maps = window.naver?.maps;

      if (!maps?.Map) {
        fail();
        return;
      }

      delete window[callbackName];
      resolve(maps);
    };

    script.onerror = fail;
    document.head.append(script);
  });

  return sdkPromise;
}

function markerIcon(maps, point, isDestination) {
  const content = document.createElement("div");
  content.className = isDestination
    ? "halfway-pin halfway-pin--destination"
    : "halfway-pin";

  const badge = document.createElement("span");
  badge.className = "halfway-pin__badge";
  badge.textContent = isDestination ? "★" : point.nickname?.slice(0, 1) || "나";

  const label = document.createElement("span");
  label.className = "halfway-pin__label";
  label.textContent = point.place_name;

  content.append(badge, label);

  return {
    content,
    anchor: new maps.Point(18, 36),
  };
}

export default function NaverMeetingMap({ locations, destination }) {
  const mapElement = useRef(null);
  const [instance, setInstance] = useState(null);
  const [error, setError] = useState("");

  const focus = destination ?? locations[0];
  const latitude = focus?.latitude;
  const longitude = focus?.longitude;

  useEffect(() => {
    let cancelled = false;
    let map;

    loadMapSdk()
      .then((maps) => {
        if (cancelled) return;

        map = new maps.Map(mapElement.current, {
          center: new maps.LatLng(37.5665, 126.978),
          zoom: NEIGHBORHOOD_ZOOM,
          minZoom: NEIGHBORHOOD_ZOOM,
          maxZoom: NEIGHBORHOOD_ZOOM,
          zoomControl: false,
          scrollWheel: false,
          pinchZoom: false,
          draggable: true,
          ...(styleId ? { gl: true, customStyleId: styleId } : {}),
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

    const markers = points.map(
      (point) =>
        new maps.Marker({
          map,
          position: new maps.LatLng(point.latitude, point.longitude),
          title: point.place_name,
          icon: markerIcon(maps, point, point === destination),
        }),
    );

    return () => {
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [instance, locations, destination]);

  useEffect(() => {
    if (!instance || latitude == null || longitude == null) return;

    const { maps, map } = instance;
    map.setCenter(new maps.LatLng(latitude, longitude));
  }, [instance, latitude, longitude]);

  return (
    <div className="large-map halfway-live-map">
      <div
        ref={mapElement}
        style={{ width: "100%", height: "100%" }}
        aria-label="네이버 지도"
      />

      <div className="halfway-map-caption">
        {error ? (
          <span role="alert">{error}</span>
        ) : (
          <span>
            {locations.length
              ? `출발지 ${locations.length}곳`
              : "출발지를 선택하면 지도에 표시돼요"}
          </span>
        )}
      </div>
    </div>
  );
}