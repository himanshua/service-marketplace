"use client";
import { useEffect } from "react";

export default function ClientVisitLogger() {
  useEffect(() => {
    let alreadyLogged = false;
    let alreadyLoggedGeo = false;
    try {
      alreadyLogged = !!sessionStorage.getItem("aheadterra_visit_logged");
      alreadyLoggedGeo = !!sessionStorage.getItem("aheadterra_visit_logged_geo");
    } catch (e) {
      alreadyLogged = false;
      alreadyLoggedGeo = false;
    }
    (async () => {
      try {
        const getGeoBestEffort = async () => {
          try {
            if (typeof navigator === 'undefined' || !navigator.geolocation) return null;

            // If the browser explicitly denies, don't prompt.
            let permissionState = 'unknown';
            if (navigator.permissions?.query) {
              try {
                const status = await navigator.permissions.query({ name: 'geolocation' });
                if (status && status.state === 'denied') return null;
                if (status && status.state) permissionState = status.state;
              } catch (e) {
                // ignore
              }
            }

            // When permission is in "prompt" state, the user needs time to tap Allow.
            // Use longer timeouts so we can capture GPS on first visit.
            const overallTimeoutMs = permissionState === 'prompt' ? 22000 : 7000;
            const geoTimeoutMs = permissionState === 'prompt' ? 20000 : 6000;
            const maximumAgeMs = permissionState === 'prompt' ? 0 : 30000;

            const pos = await new Promise((resolve) => {
              let done = false;
              const t = setTimeout(() => {
                if (done) return;
                done = true;
                resolve(null);
              }, overallTimeoutMs);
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
                  { enableHighAccuracy: true, timeout: geoTimeoutMs, maximumAge: maximumAgeMs }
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

        // For first-time logging, try to include GPS if available.
        // If we've already logged in this tab, we still allow a one-time follow-up
        // POST with GPS to improve locality (neighborhood-level).
        const shouldTryGeo = !alreadyLoggedGeo;
        const geo = shouldTryGeo ? await getGeoBestEffort() : null;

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
          ...(geo
            ? {
                latitude: geo.latitude,
                longitude: geo.longitude,
                meta: {
                  geoAccuracy: geo.accuracy,
                  geoSource: 'browser',
                  webdriver: typeof navigator !== 'undefined' ? navigator.webdriver === true : false,
                },
              }
            : {}),
        };

        // If there is no geo, still pass webdriver as a bot signal.
        if (!payload.meta) {
          payload.meta = { webdriver: typeof navigator !== 'undefined' ? navigator.webdriver === true : false };
        }

        // If we already logged and we didn't get geo, don't post again.
        if (!alreadyLogged || geo) {
          await fetch('/api/visitors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        }
        try {
          sessionStorage.setItem('aheadterra_visit_logged', '1');
          if (geo) sessionStorage.setItem('aheadterra_visit_logged_geo', '1');
        } catch (e) {}
      } catch (e) {
        // fallback to simple POST
        if (!alreadyLogged) {
          fetch('/api/visitors', { method: 'POST' }).catch(() => {});
        }
        try { sessionStorage.setItem('aheadterra_visit_logged', '1'); } catch (e) {}
      }
    })();
  }, []);
  return null;
}
