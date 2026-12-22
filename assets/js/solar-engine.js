/**
 * solar-engine.js - Pure-JS NOAA Solar Position, Golden/Blue Hour,
 * Twilight, Azimuth Compass & .ics Calendar Reminder Engine.
 */
(function (global) {
  'use strict';

  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  const CITIES = [
    // China Photography & Major Cities
    { id: 'beijing', zh: '北京', en: 'Beijing', regionZh: '中国', regionEn: 'China', lat: 39.9042, lng: 116.4074, tz: 'Asia/Shanghai' },
    { id: 'shanghai', zh: '上海', en: 'Shanghai', regionZh: '中国', regionEn: 'China', lat: 31.2304, lng: 121.4737, tz: 'Asia/Shanghai' },
    { id: 'guangzhou', zh: '广州', en: 'Guangzhou', regionZh: '中国', regionEn: 'China', lat: 23.1291, lng: 113.2644, tz: 'Asia/Shanghai' },
    { id: 'shenzhen', zh: '深圳', en: 'Shenzhen', regionZh: '中国', regionEn: 'China', lat: 22.5431, lng: 114.0579, tz: 'Asia/Shanghai' },
    { id: 'hangzhou', zh: '杭州 (西湖)', en: 'Hangzhou', regionZh: '中国', regionEn: 'China', lat: 30.2489, lng: 120.1456, tz: 'Asia/Shanghai' },
    { id: 'chengdu', zh: '成都', en: 'Chengdu', regionZh: '中国', regionEn: 'China', lat: 30.5728, lng: 104.0668, tz: 'Asia/Shanghai' },
    { id: 'chongqing', zh: '重庆', en: 'Chongqing', regionZh: '中国', regionEn: 'China', lat: 29.5630, lng: 106.5516, tz: 'Asia/Shanghai' },
    { id: 'nanjing', zh: '南京', en: 'Nanjing', regionZh: '中国', regionEn: 'China', lat: 32.0603, lng: 118.7969, tz: 'Asia/Shanghai' },
    { id: 'xian', zh: '西安', en: 'Xi\'an', regionZh: '中国', regionEn: 'China', lat: 34.3416, lng: 108.9398, tz: 'Asia/Shanghai' },
    { id: 'qingdao', zh: '青岛', en: 'Qingdao', regionZh: '中国', regionEn: 'China', lat: 36.0671, lng: 120.3826, tz: 'Asia/Shanghai' },
    { id: 'wuhan', zh: '武汉', en: 'Wuhan', regionZh: '中国', regionEn: 'China', lat: 30.5928, lng: 114.3055, tz: 'Asia/Shanghai' },
    { id: 'xiamen', zh: '厦门', en: 'Xiamen', regionZh: '中国', regionEn: 'China', lat: 24.4798, lng: 118.0894, tz: 'Asia/Shanghai' },
    { id: 'harbin', zh: '哈尔滨', en: 'Harbin', regionZh: '中国', regionEn: 'China', lat: 45.8038, lng: 126.5350, tz: 'Asia/Shanghai' },
    { id: 'lhasa', zh: '拉萨 (布达拉宫)', en: 'Lhasa', regionZh: '中国西藏', regionEn: 'Tibet, China', lat: 29.6525, lng: 91.1172, tz: 'Asia/Shanghai' },
    { id: 'dali', zh: '大理 (洱海)', en: 'Dali', regionZh: '中国云南', regionEn: 'Yunnan, China', lat: 25.6065, lng: 100.2676, tz: 'Asia/Shanghai' },
    { id: 'lijiang', zh: '丽江 (玉龙雪山)', en: 'Lijiang', regionZh: '中国云南', regionEn: 'Yunnan, China', lat: 26.8550, lng: 100.2278, tz: 'Asia/Shanghai' },
    { id: 'shangrila', zh: '香格里拉 (梅里雪山)', en: 'Shangri-La', regionZh: '中国云南', regionEn: 'Yunnan, China', lat: 27.8269, lng: 99.7064, tz: 'Asia/Shanghai' },
    { id: 'daocheng', zh: '稻城亚丁', en: 'Daocheng Yading', regionZh: '中国川西', regionEn: 'Sichuan, China', lat: 28.4581, lng: 100.3204, tz: 'Asia/Shanghai' },
    { id: 'zhangjiajie', zh: '张家界', en: 'Zhangjiajie', regionZh: '中国湖南', regionEn: 'Hunan, China', lat: 29.1171, lng: 110.4792, tz: 'Asia/Shanghai' },
    { id: 'huangshan', zh: '黄山风景区', en: 'Mount Huangshan', regionZh: '中国安徽', regionEn: 'Anhui, China', lat: 30.1328, lng: 118.1708, tz: 'Asia/Shanghai' },
    { id: 'guilin', zh: '桂林 (阳朔)', en: 'Guilin', regionZh: '中国广西', regionEn: 'Guangxi, China', lat: 25.2736, lng: 110.2902, tz: 'Asia/Shanghai' },
    { id: 'sanya', zh: '三亚', en: 'Sanya', regionZh: '中国海南', regionEn: 'Hainan, China', lat: 18.2528, lng: 109.5119, tz: 'Asia/Shanghai' },
    { id: 'sayram', zh: '新疆赛里木湖', en: 'Sayram Lake', regionZh: '中国新疆', regionEn: 'Xinjiang, China', lat: 44.5833, lng: 81.1667, tz: 'Asia/Shanghai' },
    { id: 'hongkong', zh: '香港 (维多利亚港)', en: 'Hong Kong', regionZh: '中国', regionEn: 'Hong Kong', lat: 22.3193, lng: 114.1694, tz: 'Asia/Hong_Kong' },
    { id: 'taipei', zh: '台北', en: 'Taipei', regionZh: '中国台湾', regionEn: 'Taiwan', lat: 25.0330, lng: 121.5654, tz: 'Asia/Taipei' },
    // Global Photography Destinations
    { id: 'tokyo', zh: '东京', en: 'Tokyo', regionZh: '日本', regionEn: 'Japan', lat: 35.6762, lng: 139.6503, tz: 'Asia/Tokyo' },
    { id: 'kyoto', zh: '京都', en: 'Kyoto', regionZh: '日本', regionEn: 'Japan', lat: 35.0116, lng: 135.7681, tz: 'Asia/Tokyo' },
    { id: 'fuji', zh: '富士山 (河口湖)', en: 'Mt. Fuji', regionZh: '日本', regionEn: 'Japan', lat: 35.5021, lng: 138.7548, tz: 'Asia/Tokyo' },
    { id: 'seoul', zh: '首尔', en: 'Seoul', regionZh: '韩国', regionEn: 'South Korea', lat: 37.5665, lng: 126.9780, tz: 'Asia/Seoul' },
    { id: 'singapore', zh: '新加坡', en: 'Singapore', regionZh: '新加坡', regionEn: 'Singapore', lat: 1.3521, lng: 103.8198, tz: 'Asia/Singapore' },
    { id: 'bangkok', zh: '曼谷', en: 'Bangkok', regionZh: '泰国', regionEn: 'Thailand', lat: 13.7563, lng: 100.5018, tz: 'Asia/Bangkok' },
    { id: 'bali', zh: '巴厘岛', en: 'Bali', regionZh: '印度尼西亚', regionEn: 'Indonesia', lat: -8.4095, lng: 115.1889, tz: 'Asia/Makassar' },
    { id: 'dubai', zh: '迪拜', en: 'Dubai', regionZh: '阿联酋', regionEn: 'UAE', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
    { id: 'istanbul', zh: '伊斯坦布尔', en: 'Istanbul', regionZh: '土耳其', regionEn: 'Turkey', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
    { id: 'cairo', zh: '开罗 (金字塔)', en: 'Cairo', regionZh: '埃及', regionEn: 'Egypt', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
    { id: 'santorini', zh: '圣托里尼', en: 'Santorini', regionZh: '希腊', regionEn: 'Greece', lat: 36.3932, lng: 25.4615, tz: 'Europe/Athens' },
    { id: 'rome', zh: '罗马', en: 'Rome', regionZh: '意大利', regionEn: 'Italy', lat: 41.9028, lng: 12.4964, tz: 'Europe/Rome' },
    { id: 'venice', zh: '威尼斯', en: 'Venice', regionZh: '意大利', regionEn: 'Italy', lat: 45.4408, lng: 12.3155, tz: 'Europe/Rome' },
    { id: 'zermatt', zh: '采尔马特 (马特洪峰)', en: 'Zermatt', regionZh: '瑞士', regionEn: 'Switzerland', lat: 46.0207, lng: 7.7491, tz: 'Europe/Zurich' },
    { id: 'paris', zh: '巴黎', en: 'Paris', regionZh: '法国', regionEn: 'France', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris' },
    { id: 'london', zh: '伦敦', en: 'London', regionZh: '英国', regionEn: 'UK', lat: 51.5072, lng: -0.1276, tz: 'Europe/London' },
    { id: 'edinburgh', zh: '爱丁堡', en: 'Edinburgh', regionZh: '英国', regionEn: 'UK', lat: 55.9533, lng: -3.1883, tz: 'Europe/London' },
    { id: 'reykjavik', zh: '雷克雅未克', en: 'Reykjavik', regionZh: '冰岛', regionEn: 'Iceland', lat: 64.1466, lng: -21.9426, tz: 'Atlantic/Reykjavik' },
    { id: 'tromso', zh: '特罗姆瑟 (极光圈)', en: 'Tromso', regionZh: '挪威', regionEn: 'Norway', lat: 69.6492, lng: 18.9553, tz: 'Europe/Oslo' },
    { id: 'newyork', zh: '纽约', en: 'New York', regionZh: '美国', regionEn: 'USA', lat: 40.7128, lng: -74.0060, tz: 'America/New_York' },
    { id: 'sanfrancisco', zh: '旧金山 (金门大桥)', en: 'San Francisco', regionZh: '美国', regionEn: 'USA', lat: 37.7749, lng: -122.4194, tz: 'America/Los_Angeles' },
    { id: 'losangeles', zh: '洛杉矶', en: 'Los Angeles', regionZh: '美国', regionEn: 'USA', lat: 34.0522, lng: -118.2437, tz: 'America/Los_Angeles' },
    { id: 'page', zh: '佩吉 (羚羊谷/马蹄湾)', en: 'Page / Antelope Canyon', regionZh: '美国', regionEn: 'USA', lat: 36.9147, lng: -111.4558, tz: 'America/Phoenix' },
    { id: 'banff', zh: '班夫国家公园', en: 'Banff', regionZh: '加拿大', regionEn: 'Canada', lat: 51.1784, lng: -115.5708, tz: 'America/Edmonton' },
    { id: 'sydney', zh: '悉尼', en: 'Sydney', regionZh: '澳大利亚', regionEn: 'Australia', lat: -33.8688, lng: 151.2093, tz: 'Australia/Sydney' },
    { id: 'queenstown', zh: '皇后镇', en: 'Queenstown', regionZh: '新西兰', regionEn: 'New Zealand', lat: -45.0312, lng: 168.6626, tz: 'Pacific/Auckland' }
  ];

  /**
   * Compute UTC offset in minutes for an IANA timezone on a specific (year, month, day).
   */
  function getTimeZoneOffsetMinutes(timeZone, year, month, day) {
    if (!timeZone) return -new Date(year, month - 1, day, 12).getTimezoneOffset();
    try {
      const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: false
      });
      const parts = {};
      fmt.formatToParts(utcDate).forEach(p => { if (p.type !== 'literal') parts[p.type] = p.value; });
      const hr = parts.hour === '24' ? 0 : parseInt(parts.hour, 10);
      const tzAsUtc = Date.UTC(
        parseInt(parts.year, 10),
        parseInt(parts.month, 10) - 1,
        parseInt(parts.day, 10),
        hr,
        parseInt(parts.minute, 10),
        parseInt(parts.second, 10)
      );
      return Math.round((tzAsUtc - utcDate.getTime()) / 60000);
    } catch (_) {
      return -new Date(year, month - 1, day, 12).getTimezoneOffset();
    }
  }

  /**
   * Julian Day at 00:00 UTC + fractional UTC minutes (can be negative or > 1440).
   */
  function toJulianDay(year, month, day, utcMinutes) {
    const ms = Date.UTC(year, month - 1, day, 0, 0, 0) + utcMinutes * 60000;
    return ms / 86400000 + 2440587.5;
  }

  /**
   * NOAA Solar Position for an exact instant (year, month, day, utcMinutes, lat, lng).
   * Returns { elevationDeg, azimuthDeg, declinationDeg, eqTimeMin, subsolarLng }.
   */
  function getSolarPosition(year, month, day, utcMinutes, lat, lng) {
    const jd = toJulianDay(year, month, day, utcMinutes);
    const t = (jd - 2451545.0) / 36525.0; // Julian century

    const geomMeanLongSun = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
    const geomMeanAnomSun = 357.52911 + t * (35999.05029 - 0.0001537 * t);
    const eccentEarthOrbit = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);

    const sunEqOfCtr =
      Math.sin(geomMeanAnomSun * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
      Math.sin(2 * geomMeanAnomSun * RAD) * (0.019993 - 0.000101 * t) +
      Math.sin(3 * geomMeanAnomSun * RAD) * 0.000289;

    const sunTrueLong = geomMeanLongSun + sunEqOfCtr;
    const sunAppLong = sunTrueLong - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD);

    const meanObliqEcliptic = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
    const obliqCorr = meanObliqEcliptic + 0.00256 * Math.cos((125.04 - 1934.136 * t) * RAD);

    const declRad = Math.asin(Math.sin(obliqCorr * RAD) * Math.sin(sunAppLong * RAD));
    const declinationDeg = declRad * DEG;

    const y = Math.tan((obliqCorr / 2) * RAD) ** 2;
    const eqTimeMin = 4 * DEG * (
      y * Math.sin(2 * geomMeanLongSun * RAD) -
      2 * eccentEarthOrbit * Math.sin(geomMeanAnomSun * RAD) +
      4 * eccentEarthOrbit * y * Math.sin(geomMeanAnomSun * RAD) * Math.cos(2 * geomMeanLongSun * RAD) -
      0.5 * y * y * Math.sin(4 * geomMeanLongSun * RAD) -
      1.25 * eccentEarthOrbit * eccentEarthOrbit * Math.sin(2 * geomMeanAnomSun * RAD)
    );

    // Normalize utcMinutes within the day modulo 1440 for hour angle
    const utcMod = ((utcMinutes % 1440) + 1440) % 1440;
    const trueSolarTime = (utcMod + eqTimeMin + 4 * lng + 1440) % 1440;
    let hourAngleDeg = trueSolarTime / 4 - 180;
    if (hourAngleDeg < -180) hourAngleDeg += 360;

    const latRad = lat * RAD;
    const haRad = hourAngleDeg * RAD;

    const cosZenith = Math.max(-1, Math.min(1,
      Math.sin(latRad) * Math.sin(declRad) +
      Math.cos(latRad) * Math.cos(declRad) * Math.cos(haRad)
    ));
    const zenithDeg = Math.acos(cosZenith) * DEG;
    const rawElev = 90 - zenithDeg;

    // Atmospheric refraction correction (NOAA formula)
    let refraction = 0;
    if (rawElev > 85) {
      refraction = 0;
    } else if (rawElev > 5) {
      refraction = (58.1 / Math.tan(rawElev * RAD) - 0.07 / Math.pow(Math.tan(rawElev * RAD), 3) + 0.000086 / Math.pow(Math.tan(rawElev * RAD), 5)) / 3600;
    } else if (rawElev > -0.575) {
      refraction = (1735 + rawElev * (-518.2 + rawElev * (103.4 + rawElev * (-12.79 + rawElev * 0.711)))) / 3600;
    } else {
      refraction = (-20.774 / Math.tan(rawElev * RAD)) / 3600;
    }
    const elevationDeg = rawElev + refraction;

    let azimuthDeg;
    const denom = Math.cos(latRad) * Math.sin(zenithDeg * RAD);
    if (Math.abs(denom) < 1e-9) {
      azimuthDeg = lat >= 0 ? 180 : 0;
    } else {
      const cosAz = Math.max(-1, Math.min(1, (Math.sin(latRad) * cosZenith - Math.sin(declRad)) / denom));
      const az = Math.acos(cosAz) * DEG;
      azimuthDeg = hourAngleDeg > 0 ? (az + 180) % 360 : (540 - az) % 360;
    }

    const subsolarLng = ((12 - utcMod / 60) * 15 - eqTimeMin * 0.25 + 540) % 360 - 180;
    return { elevationDeg, rawElev, azimuthDeg, declinationDeg, eqTimeMin, subsolarLng };
  }

  /**
   * Find local-day solar crossings for any target raw elevation (e.g. -0.833, -4, -6, 6).
   * Returns { noonLocalMin, sunrise, sunset, goldenMorning, goldenEvening, blueMorning, blueEvening, ... }
   */
  function getDaySolarEvents(year, month, day, lat, lng, tzOffsetMin) {
    // Estimate solar noon in local minutes
    const midUtcMin = 720 - tzOffsetMin;
    const midPos = getSolarPosition(year, month, day, midUtcMin, lat, lng);
    const noonUtcMin = 720 - 4 * lng - midPos.eqTimeMin;
    const noonLocalMin = noonUtcMin + tzOffsetMin;
    const noonPos = getSolarPosition(year, month, day, noonUtcMin, lat, lng);

    function findCrossing(targetDeg, startLocalMin, endLocalMin, rising) {
      const steps = 48;
      const step = (endLocalMin - startLocalMin) / steps;
      let prevT = startLocalMin;
      let prevVal = getSolarPosition(year, month, day, prevT - tzOffsetMin, lat, lng).rawElev - targetDeg;

      for (let i = 1; i <= steps; i++) {
        const curT = startLocalMin + i * step;
        const curVal = getSolarPosition(year, month, day, curT - tzOffsetMin, lat, lng).rawElev - targetDeg;
        const crossed = rising ? (prevVal <= 0 && curVal >= 0) : (prevVal >= 0 && curVal <= 0);
        if (crossed) {
          let lo = prevT, hi = curT;
          for (let b = 0; b < 14; b++) {
            const m = (lo + hi) * 0.5;
            const mv = getSolarPosition(year, month, day, m - tzOffsetMin, lat, lng).rawElev - targetDeg;
            if ((rising && mv < 0) || (!rising && mv > 0)) lo = m;
            else hi = m;
          }
          const exactLocal = (lo + hi) * 0.5;
          const pos = getSolarPosition(year, month, day, exactLocal - tzOffsetMin, lat, lng);
          return { localMin: exactLocal, azimuthDeg: pos.azimuthDeg };
        }
        prevT = curT;
        prevVal = curVal;
      }
      return null;
    }

    const amStart = noonLocalMin - 720;
    const pmEnd = noonLocalMin + 720;

    const sunrise = findCrossing(-0.833, amStart, noonLocalMin, true);
    const sunset = findCrossing(-0.833, noonLocalMin, pmEnd, false);

    const civilDawn = findCrossing(-6, amStart, noonLocalMin, true);
    const civilDusk = findCrossing(-6, noonLocalMin, pmEnd, false);
    const blueEndAm = findCrossing(-4, amStart, noonLocalMin, true);
    const blueStartPm = findCrossing(-4, noonLocalMin, pmEnd, false);
    const goldenEndAm = findCrossing(6, amStart, noonLocalMin, true);
    const goldenStartPm = findCrossing(6, noonLocalMin, pmEnd, false);
    const nautDawn = findCrossing(-12, amStart, noonLocalMin, true);
    const nautDusk = findCrossing(-12, noonLocalMin, pmEnd, false);

    let dayLengthMin = 0;
    if (sunrise && sunset) {
      dayLengthMin = Math.round(sunset.localMin - sunrise.localMin);
    } else if (noonPos.rawElev > -0.833) {
      dayLengthMin = 1440; // Polar day
    }

    return {
      tzOffsetMin,
      noon: { localMin: noonLocalMin, elevationDeg: noonPos.elevationDeg, azimuthDeg: noonPos.azimuthDeg },
      sunrise,
      sunset,
      dayLengthMin,
      blueMorning: (civilDawn && blueEndAm) ? { start: civilDawn.localMin, end: blueEndAm.localMin } : null,
      goldenMorning: (blueEndAm && goldenEndAm) ? { start: blueEndAm.localMin, end: goldenEndAm.localMin } : null,
      goldenEvening: (goldenStartPm && blueStartPm) ? { start: goldenStartPm.localMin, end: blueStartPm.localMin } : null,
      blueEvening: (blueStartPm && civilDusk) ? { start: blueStartPm.localMin, end: civilDusk.localMin } : null,
      civilDawn: civilDawn ? civilDawn.localMin : null,
      civilDusk: civilDusk ? civilDusk.localMin : null,
      nautDawn: nautDawn ? nautDawn.localMin : null,
      nautDusk: nautDusk ? nautDusk.localMin : null,
      declinationDeg: noonPos.declinationDeg
    };
  }

  function formatMin(localMin) {
    if (localMin === null || localMin === undefined || isNaN(localMin)) return '—';
    let rounded = Math.round(localMin);
    let prefix = '';
    if (rounded < 0) { rounded += 1440; prefix = '-1d '; }
    else if (rounded >= 1440) { rounded -= 1440; prefix = '+1d '; }
    const hh = String(Math.floor(rounded / 60)).padStart(2, '0');
    const mm = String(rounded % 60).padStart(2, '0');
    return prefix + hh + ':' + mm;
  }

  function formatDuration(mins) {
    if (mins <= 0) return '0h 00m';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function createIcsContent(title, description, locationName, year, month, day, startLocalMin, endLocalMin, tzOffsetMin) {
    function toUtcStamp(localMin) {
      const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0) + (localMin - tzOffsetMin) * 60000;
      const d = new Date(utcMs);
      return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    }
    const uid = `golden-hour-${Date.now()}@tools.ucncn.cn`;
    const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NoHeartburn Tools//Golden Hour Compass//EN',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toUtcStamp(startLocalMin)}`,
      `DTEND:${toUtcStamp(endLocalMin)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
      `LOCATION:${locationName}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${title}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
  }

  global.SolarEngine = {
    CITIES,
    getTimeZoneOffsetMinutes,
    getSolarPosition,
    getDaySolarEvents,
    formatMin,
    formatDuration,
    createIcsContent
  };
})(window);
