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
      reject(
        new Error(
          "네이버 지도를 불러오지 못했어요. Client ID와 웹 서비스 URL을 확인해 주세요.",
        ),
      );
    }

    script.onload = () => {
      const maps = window.naver?.maps;
      if (maps?.Map) {
        resolve(maps);
      } else {
        fail();
      }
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

  useEffect(() => {
    let cancelled = false;
    let map;

    loadMapSdk()
      .then((maps) => {
        if (cancelled) return;

        map = new maps.Map(mapElement.current, {
          center: new maps.LatLng(37.5665, 126.978),
         zoom: 15,
        minZoom: 15,
        maxZoom: 15,
        zoomControl: false,
        scrollWheel: false,
        pinchZoom: false,
        draggable: true,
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

    const markers = positions.map((position, index) => {
      const point = points[index];

      return new maps.Marker({
        map,
        position,
        title: point.place_name,
        icon: markerIcon(maps, point, point === destination),
      });
    });

    if (positions.length === 1) {
        if (positions.length > 0) {
        map.setCenter(destination ? positions.at(-1) : positions[0]);
    }
    }

    return () => {
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [instance, locations, destination]);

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