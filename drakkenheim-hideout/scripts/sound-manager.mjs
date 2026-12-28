/**
 * Drakkenheim Hideout v2.0 — Процедурный Web Audio движок + поддержка кастомных звуков Foundry.
 * Без внешних зависимостей, с клиентской настройкой громкости и отключения.
 */

import { MODULE_ID } from "./data-preset.mjs";

let audioCtx = null;

export function isSoundEnabled() {
  try {
    return Boolean(game.settings.get(MODULE_ID, "enableSounds"));
  } catch {
    return true;
  }
}

export function getSoundVolume() {
  try {
    const v = Number(game.settings.get(MODULE_ID, "soundVolume"));
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.6;
  } catch {
    return 0.6;
  }
}

export async function toggleSoundEnabled() {
  const next = !isSoundEnabled();
  try {
    await game.settings.set(MODULE_ID, "enableSounds", next);
  } catch {}
  return next;
}

function getContext() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function createNoiseBuffer(ac, durSec) {
  const len = Math.max(1, Math.floor(ac.sampleRate * durSec));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  return buf;
}

function mapStationToCraftSound(stationId) {
  switch (stationId) {
    case "workshop":    return "anvil";
    case "alchemy":     return "alchemy";
    case "medbay":      return "medbay";
    case "kitchen":     return "kitchen";
    case "vault":       return "vault";
    case "cartography": return "parchment";
    case "perimeter":   return "vault";
    default:            return "anvil";
  }
}

/**
 * Проигрывает тематический звук Убежища.
 * @param {"craft"|"upgrade"|"coins"|"stash"|"action"|"rad"|"click"|"error"} kind
 * @param {{ stationId?: string }} [opts]
 */
export function playHideoutSound(kind, { stationId = "" } = {}) {
  if (!isSoundEnabled()) return;
  const vol = getSoundVolume();
  if (vol <= 0.005) return;

  // Опциональный кастомный аудиофайл для крафта (через Foundry v14 AudioHelper)
  if (kind === "craft") {
    try {
      const customSrc = String(game.settings.get(MODULE_ID, "customCraftSound") || "").trim();
      const helper = foundry?.audio?.AudioHelper;
      if (customSrc && helper?.play) {
        helper.play({ src: customSrc, volume: vol, autoplay: true, loop: false }, false);
        return;
      }
    } catch {}
  }

  const ac = getContext();
  if (!ac) return;

  try {
    const master = ac.createGain();
    master.gain.value = vol;
    master.connect(ac.destination);

    const now = ac.currentTime;
    const resolved = kind === "craft"
      ? mapStationToCraftSound(stationId)
      : (kind === "action" ? mapStationToCraftSound(stationId) : kind);

    if (resolved === "anvil") {
      // Двойной удар молота о наковальню + шипение закалки/искр
      [0, 0.16].forEach((offset, idx) => {
        const t = now + offset;
        const freqs = idx === 0 ? [510, 1260, 2120] : [585, 1440, 2460];
        freqs.forEach((f, i) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = i === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(f, t);
          osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.34);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.18 / (i + 1), t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0008, t + (idx === 1 ? 0.44 : 0.24));
          osc.connect(g).connect(master);
          osc.start(t);
          osc.stop(t + 0.48);
        });
      });

      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 0.28);
      const hp = ac.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 2700;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.001, now + 0.17);
      ng.gain.linearRampToValueAtTime(0.08, now + 0.21);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      src.connect(hp).connect(ng).connect(master);
      src.start(now + 0.17);
    }

    else if (resolved === "alchemy") {
      // Бульканье колбы + хрустальный октариновый перезвон
      [0, 0.075, 0.145, 0.22].forEach((off, idx) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        const base = 290 + idx * 95;
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.065);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.095);
      });
      [880, 1318.5].forEach((f, i) => {
        const t = now + 0.25 + i * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.016);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.54);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    }

    else if (resolved === "medbay" || resolved === "kitchen") {
      // Тёплый целебный / очаговый аккорд
      const notes = resolved === "kitchen" ? [392, 493.88, 587.33] : [523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.44);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }

    else if (resolved === "vault") {
      // Тяжёлый металлический засов + глухой щелчок замка
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.17);

      const clack = ac.createOscillator();
      const cg = ac.createGain();
      clack.type = "sine";
      clack.frequency.value = 920;
      cg.gain.setValueAtTime(0.001, now + 0.12);
      cg.gain.linearRampToValueAtTime(0.08, now + 0.13);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      clack.connect(cg).connect(master);
      clack.start(now + 0.12);
      clack.stop(now + 0.27);
    }

    else if (resolved === "parchment") {
      // Мягкий шорох пергамента/карты
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 0.2);
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800;
      bp.Q.value = 1.4;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      src.connect(bp).connect(g).connect(master);
      src.start(now);
    }

    else if (resolved === "upgrade") {
      // Торжественный аккорд повышения тира станции
      [220, 329.63, 440, 659.25].forEach((f, idx) => {
        const t = now + idx * 0.075;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = idx < 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.92);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.96);
      });
    }

    else if (resolved === "coins") {
      // Звон золотых монет
      [0, 0.055, 0.11].forEach((off, i) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.value = 2550 + i * 430;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    }

    else if (resolved === "stash") {
      // Щелчок крышки сундука
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.11);
      g.gain.setValueAtTime(0.19, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    else if (resolved === "rad") {
      // Гул делериума + короткие щелчки дозиметра
      const osc = ac.createOscillator();
      const g = ac.createGain();
      const filt = ac.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = 340;
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.linearRampToValueAtTime(90, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(filt).connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.6);

      [0.04, 0.11, 0.17, 0.29, 0.36].forEach((off) => {
        const s = ac.createBufferSource();
        s.buffer = createNoiseBuffer(ac, 0.012);
        const cg = ac.createGain();
        cg.gain.value = 0.09;
        s.connect(cg).connect(master);
        s.start(now + off);
      });
    }

    else if (resolved === "error") {
      [0, 0.1].forEach((off) => {
        const t = now + off;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.value = 170;
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(g).connect(master);
        osc.start(t);
        osc.stop(t + 0.1);
      });
    }

    else {
      // Лёгкий тактильный клик интерфейса
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.032);
      g.gain.setValueAtTime(0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  } catch (err) {
    console.debug(`${MODULE_ID}: audio playback skipped`, err);
  }
}
