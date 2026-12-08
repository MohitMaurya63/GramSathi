import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import api from '../api/axios';

const LocationContext = createContext(null);
const STORAGE_KEY = 'gramsathi_user_location_v2';

export const LocationProvider = ({ children }) => {
  const { user } = useSelector((state) => state.auth);
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.state || '';
    } catch {
      return '';
    }
  });

  const [district, setDistrict] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.district || '';
    } catch {
      return '';
    }
  });

  const [block, setBlock] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.block || '';
    } catch {
      return '';
    }
  });

  const [village, setVillage] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.village || '';
    } catch {
      return '';
    }
  });

  const [coords, setCoords] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.coords || null;
    } catch {
      return null;
    }
  });

  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);

  // Auto-sync from logged-in user's profile when available (only if no district was explicitly chosen or it matches)
  useEffect(() => {
    if (user?.state && user?.district) {
      setState((prev) => prev || user.state);
      setDistrict((prev) => prev || user.district);
      if (!district || district.toLowerCase() === user.district.toLowerCase()) {
        if (user.block) setBlock((prev) => prev || user.block);
        if (user.village) setVillage((prev) => prev || user.village);
      }
    }
  }, [user?.state, user?.district, user?.block, user?.village]);

  const updateDistrict = useCallback((nextDistrict) => {
    setDistrict((prev) => {
      if (prev && nextDistrict && prev.toLowerCase() !== nextDistrict.toLowerCase()) {
        setBlock('');
        setVillage('');
      }
      return nextDistrict;
    });
  }, []);

  // Persist user's live detected/selected location
  useEffect(() => {
    if (!state && !district && !block && !village && !coords) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, district, block, village, coords }));
    } catch {}
  }, [state, district, block, village, coords]);

  // 1. Fetch all Indian States live from API
  useEffect(() => {
    const loadStates = async () => {
      try {
        setLoadingStates(true);
        const res = await api.get('/locations/states');
        const list = res.data?.data || [];
        if (list.length > 0) {
          setStatesList(list);
          setState((prev) => prev || list[0]);
        }
      } catch (err) {
        console.error('[LocationContext] Failed to fetch states:', err);
      } finally {
        setLoadingStates(false);
      }
    };
    loadStates();
  }, []);

  // 2. Fetch live Districts whenever State changes
  useEffect(() => {
    if (!state) return;
    const loadDistricts = async () => {
      try {
        setLoadingDistricts(true);
        const res = await api.get(`/locations/districts?state=${encodeURIComponent(state)}`);
        const list = res.data?.data || [];
        setDistrictsList(list);
        if (list.length > 0) {
          setDistrict((prev) =>
            prev && list.some((d) => d.toLowerCase() === prev.toLowerCase()) ? prev : list[0]
          );
        }
      } catch (err) {
        console.error('[LocationContext] Failed to fetch districts:', err);
      } finally {
        setLoadingDistricts(false);
      }
    };
    loadDistricts();
  }, [state]);

  // Helper: Free IP Geolocation fallback if GPS permission is denied
  const detectByIp = useCallback(async () => {
    try {
      const res = await fetch('https://ipwho.is/');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          if (data.region) setState(data.region);
          if (data.city) setDistrict(data.city);
          if (data.latitude && data.longitude) {
            setCoords({ lat: data.latitude, lon: data.longitude });
          }
        }
      }
    } catch {}
  }, []);

  // 3. Auto-detect live GPS + Reverse Geocode (with automatic IP Geolocation fallback)
  const detectGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      detectByIp();
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
          );
          if (res.ok) {
            const data = await res.json();
            const detectedState = data.principalSubdivision || '';
            const detectedDistrict = data.city || data.locality || '';
            const detectedVillage = data.locality && data.locality !== data.city ? data.locality : '';
            if (detectedState) setState(detectedState);
            if (detectedDistrict) setDistrict(detectedDistrict);
            if (detectedVillage) setVillage(detectedVillage);
          }
        } catch {}
        setDetectingGps(false);
      },
      async () => {
        await detectByIp();
        setDetectingGps(false);
      },
      { timeout: 8000 }
    );
  }, [detectByIp]);

  // Auto-detect on first visit
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        detectGps();
      }
    } catch {
      detectGps();
    }
  }, [detectGps]);

  const setFullLocation = useCallback((loc = {}) => {
    if (loc.state !== undefined) setState(loc.state);
    if (loc.district !== undefined) setDistrict(loc.district);
    if (loc.block !== undefined) setBlock(loc.block);
    if (loc.village !== undefined) setVillage(loc.village);
  }, []);

  return (
    <LocationContext.Provider
      value={{
        state,
        district,
        block,
        village,
        coords,
        statesList,
        districtsList,
        loadingStates,
        loadingDistricts,
        detectingGps,
        setState,
        setDistrict: updateDistrict,
        setBlock,
        setVillage,
        setFullLocation,
        setCoords,
        detectGps,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used within LocationProvider');
  }
  return ctx;
};
