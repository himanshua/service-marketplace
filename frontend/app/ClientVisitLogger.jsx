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

        const payload = { deviceId, ua, uaData, platform, languages, timezone, screenSize, hwConcurrency, deviceMemory, touchPoints };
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
