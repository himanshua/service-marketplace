"use client";
import { useEffect } from "react";

export default function ClientVisitLogger() {
  useEffect(() => {
    let alreadyLogged = false;
    try {
      alreadyLogged = !!sessionStorage.getItem("aheadterra_visit_logged");
    } catch (e) {
      alreadyLogged = false;
    }
    if (alreadyLogged) return;
    (async () => {
      try {
        const getGeoIfGranted = async () => {
          try {
            if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
            // Avoid prompting users on page load. Only use GPS if permission is already granted.
            if (navigator.permissions?.query) {
              try {
                const status = await navigator.permissions.query({ name: 'geolocation' });
                if (!status || status.state !== 'granted') return null;
              } catch (e) {
                // If Permissions API is blocked/unavailable, do not prompt.
                return null;
              }
            } else {
              return null;
            }

            const pos = await new Promise((resolve) => {
              let done = false;
              const t = setTimeout(() => {
                if (done) return;
                done = true;
                resolve(null);
              }, 2500);
              try {
                navigator.geolocation.getCurrentPosition(
                  (p) => {
                    if (done) return;
                    done = true;
                    clearTimeout(t);
                    resolve(p);
                  },
                  () => {
                    if (done) return;
                    done = true;
                    clearTimeout(t);
                    resolve(null);
                  },
                  { enableHighAccuracy: true, timeout: 2000, maximumAge: 60000 }
                );
              } catch (e) {
                if (done) return;
                done = true;
                clearTimeout(t);
                resolve(null);
              }
            });

            if (!pos || !pos.coords) return null;
            const lat = typeof pos.coords.latitude === 'number' ? pos.coords.latitude : Number(pos.coords.latitude);
            const lon = typeof pos.coords.longitude === 'number' ? pos.coords.longitude : Number(pos.coords.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
            return {
              latitude: lat,
              longitude: lon,
              accuracy: typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : null,
            };
          } catch (e) {
            return null;
          }
        };

        const key = 'visitor_device_id';
        let deviceId = null;
        try { deviceId = localStorage.getItem(key); } catch (e) {}
        if (!deviceId) {
          deviceId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
          try { localStorage.setItem(key, deviceId); } catch (e) {}
        }

        const ua = navigator.userAgent || '';
        const platform = navigator.platform || '';
        const languages = navigator.languages || (navigator.language ? [navigator.language] : []);
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        const screenSize = (typeof screen !== 'undefined') ? `${screen.width}x${screen.height}` : '';
        const hwConcurrency = navigator.hardwareConcurrency || null;
        const deviceMemory = navigator.deviceMemory || null;
        const touchPoints = navigator.maxTouchPoints || 0;

        let uaData = null;
        if (navigator.userAgentData) {
          try {
            const high = await navigator.userAgentData.getHighEntropyValues?.(['platform','model','platformVersion','uaFullVersion']) || {};
            uaData = { brands: navigator.userAgentData.brands || navigator.userAgentData.uaList || [], mobile: navigator.userAgentData.mobile, ...high };
          } catch (e) {
            uaData = { brands: navigator.userAgentData.brands, mobile: navigator.userAgentData.mobile };
          }
        }

        const geo = await getGeoIfGranted();

        const payload = {
          deviceId,
          ua,
          uaData,
          platform,
          languages,
          timezone,
          screenSize,
          hwConcurrency,
          deviceMemory,
          touchPoints,
          ...(geo ? { latitude: geo.latitude, longitude: geo.longitude, meta: { geoAccuracy: geo.accuracy, geoSource: 'browser' } } : {}),
        };
        await fetch('/api/visitors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        try { sessionStorage.setItem('aheadterra_visit_logged', '1'); } catch (e) {}
      } catch (e) {
        // fallback to simple POST
        fetch('/api/visitors', { method: 'POST' }).catch(() => {});
        try { sessionStorage.setItem('aheadterra_visit_logged', '1'); } catch (e) {}
      }
    })();
  }, []);
  return null;
}
