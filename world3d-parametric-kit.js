'use strict';

/**
 * V3 Measured Parametric 3D CAD Kit & Geometry Validator.
 * Provides real-world centimeter/meter-measured multi-part archetypes (8-16 parts each)
 * with explicit mechanical partRole & interactive animation hooks (rocker_switch, button,
 * handle, door_leaf) plus anti-stacking / backrest validation and default wall/tabletop mounts.
 */

const WORLD_SURFACE_WALL = 'wall';
const WORLD_SURFACE_TABLETOP = 'tabletop';
const WORLD_SURFACE_GROUND = 'ground';

function round3(n) {
  return Math.round((Number(n) || 0) * 1000) / 1000;
}

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

function computePartsBoundsM(parts = []) {
  if (!Array.isArray(parts) || !parts.length) {
    return {
      minX: -0.1, maxX: 0.1,
      minY: 0, maxY: 0.2,
      minZ: -0.1, maxZ: 0.1,
      dimensionsM: [0.2, 0.2, 0.2]
    };
  }
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const p of parts) {
    if (!p || typeof p !== 'object') continue;
    const pos = Array.isArray(p.pos) ? p.pos : [0, 0, 0];
    const sz = Array.isArray(p.size) ? p.size : [0.1, 0.1, 0.1];
    const px = Number(pos[0]) || 0;
    const py = Number(pos[1]) || 0;
    const pz = Number(pos[2]) || 0;
    const sx = Math.max(0.005, Number(sz[0]) || 0.02);
    const sy = Math.max(0.005, Number(sz[1]) || 0.02);
    const szz = Math.max(0.005, Number(sz[2]) || 0.02);
    minX = Math.min(minX, px - sx * 0.5);
    maxX = Math.max(maxX, px + sx * 0.5);
    minY = Math.min(minY, py - sy * 0.5);
    maxY = Math.max(maxY, py + sy * 0.5);
    minZ = Math.min(minZ, pz - szz * 0.5);
    maxZ = Math.max(maxZ, pz + szz * 0.5);
  }
  if (!Number.isFinite(minX)) {
    return { minX: -0.1, maxX: 0.1, minY: 0, maxY: 0.2, minZ: -0.1, maxZ: 0.1, dimensionsM: [0.2, 0.2, 0.2] };
  }
  return {
    minX: round3(minX), maxX: round3(maxX),
    minY: round3(minY), maxY: round3(maxY),
    minZ: round3(minZ), maxZ: round3(maxZ),
    dimensionsM: [
      round3(Math.max(0.01, maxX - minX)),
      round3(Math.max(0.01, maxY - minY)),
      round3(Math.max(0.01, maxZ - minZ))
    ]
  };
}

function annotatePartsMeasurements(parts = []) {
  return (Array.isArray(parts) ? parts : []).map((p) => {
    const sz = Array.isArray(p.size) ? p.size : [0.1, 0.1, 0.1];
    return {
      ...p,
      dimensionsCm: [
        round1((Number(sz[0]) || 0.02) * 100),
        round1((Number(sz[1]) || 0.02) * 100),
        round1((Number(sz[2]) || 0.02) * 100)
      ]
    };
  });
}

function makeBlueprint(spec) {
  const parts = annotatePartsMeasurements(spec.parts || []);
  const bounds = computePartsBoundsM(parts);
  const dimsM = spec.dimensionsM || bounds.dimensionsM;
  return {
    id: spec.id,
    name: spec.name,
    placement: spec.placement || (spec.defaultSurface === WORLD_SURFACE_WALL ? 'floating' : (spec.defaultSurface === WORLD_SURFACE_TABLETOP ? 'tabletop' : 'ground')),
    defaultSurface: spec.defaultSurface || WORLD_SURFACE_GROUND,
    defaultMountY: spec.defaultMountY != null ? Number(spec.defaultMountY) : (spec.defaultSurface === WORLD_SURFACE_WALL ? 1.32 : (spec.defaultSurface === WORLD_SURFACE_TABLETOP ? 0.78 : 0)),
    scale: Number(spec.scale) || 1.0,
    floatBob: false,
    spinSpeed: 0,
    interactive: Boolean(spec.interactive),
    interactionType: spec.interactionType || 'none',
    dimensionsM: dimsM,
    dimensionsCm: dimsM.map((m) => round1((Number(m) || 0.01) * 100)),
    notesTr: spec.notesTr || '',
    parts
  };
}

const ARCHETYPES = Object.freeze({
  wall_light_switch: makeBlueprint({
    id: 'wall_light_switch',
    name: 'Duvar Lamba Anahtarı',
    defaultSurface: WORLD_SURFACE_WALL,
    defaultMountY: 1.32,
    interactive: true,
    interactionType: 'press_switch',
    dimensionsM: [0.09, 0.14, 0.028],
    notesTr: '9×14×2.8 cm eğimli çerçeve, pirinç montaj vidaları, yeşil/amber durum LED\'i ve menteşeli basmalı anahtar mandalı.',
    parts: [
      { shape: 'roundedBox', pos: [0, 0, -0.008], size: [0.092, 0.142, 0.014], color: '#F1F5F9', roughness: 0.34, metalness: 0.05, partRole: 'body' },
      { shape: 'roundedBox', pos: [0, 0, 0.001], size: [0.072, 0.118, 0.008], color: '#E2E8F0', roughness: 0.38, metalness: 0.08, partRole: 'trim' },
      { shape: 'box', pos: [0, 0, 0.004], size: [0.046, 0.068, 0.008], color: '#334155', roughness: 0.48, metalness: 0.15, partRole: 'support' },
      { shape: 'roundedBox', pos: [0, 0.002, 0.014], size: [0.040, 0.062, 0.016], rot: [-0.24, 0, 0], color: '#FFFFFF', roughness: 0.24, metalness: 0.04, partRole: 'rocker_switch', anim: 'toggle_rocker' },
      { shape: 'box', pos: [0, 0.022, 0.020], size: [0.018, 0.004, 0.004], color: '#94A3B8', roughness: 0.35, metalness: 0.65, partRole: 'trim' },
      { shape: 'cylinder', pos: [0, 0.046, 0.004], rot: [Math.PI / 2, 0, 0], size: [0.009, 0.004, 0.009], color: '#D4AF37', roughness: 0.22, metalness: 0.92, partRole: 'trim' },
      { shape: 'cylinder', pos: [0, -0.046, 0.004], rot: [Math.PI / 2, 0, 0], size: [0.009, 0.004, 0.009], color: '#D4AF37', roughness: 0.22, metalness: 0.92, partRole: 'trim' },
      { shape: 'sphere', pos: [0, -0.026, 0.020], size: [0.009, 0.009, 0.006], color: '#22C55E', emissive: '#22C55E', emissiveIntensity: 1.5, roughness: 0.15, partRole: 'screen' }
    ]
  }),

  doorbell_panel: makeBlueprint({
    id: 'doorbell_panel',
    name: 'Kapı Zili Paneli',
    defaultSurface: WORLD_SURFACE_WALL,
    defaultMountY: 1.34,
    interactive: true,
    interactionType: 'ring_bell',
    dimensionsM: [0.08, 0.13, 0.026],
    notesTr: '8×13×2.6 cm fırçalanmış alüminyum gövde, mavi/amber LED halka, isimlik penceresi ve yaylı zil düğmesi.',
    parts: [
      { shape: 'roundedBox', pos: [0, 0, -0.008], size: [0.082, 0.132, 0.016], color: '#334155', roughness: 0.30, metalness: 0.78, partRole: 'body' },
      { shape: 'roundedBox', pos: [0, 0, 0.001], size: [0.068, 0.116, 0.006], color: '#1E293B', roughness: 0.34, metalness: 0.65, partRole: 'trim' },
      { shape: 'box', pos: [0, 0.032, 0.006], size: [0.052, 0.026, 0.005], color: '#FEF3C7', emissive: '#FDE68A', emissiveIntensity: 0.35, roughness: 0.25, partRole: 'screen' },
      { shape: 'box', pos: [0, 0.032, 0.009], size: [0.036, 0.004, 0.002], color: '#475569', roughness: 0.5, partRole: 'trim' },
      { shape: 'torus', pos: [0, -0.016, 0.007], rot: [0, 0, 0], size: [0.038, 0.007, 0.008], color: '#38BDF8', emissive: '#38BDF8', emissiveIntensity: 1.7, roughness: 0.18, partRole: 'screen' },
      { shape: 'cylinder', pos: [0, -0.016, 0.014], rot: [Math.PI / 2, 0, 0], size: [0.028, 0.018, 0.028], color: '#FACC15', emissive: '#EAB308', emissiveIntensity: 0.45, roughness: 0.24, metalness: 0.68, partRole: 'button', anim: 'press_button' },
      { shape: 'cylinder', pos: [0, 0.056, 0.004], rot: [Math.PI / 2, 0, 0], size: [0.007, 0.004, 0.007], color: '#CBD5E1', roughness: 0.2, metalness: 0.9, partRole: 'trim' },
      { shape: 'cylinder', pos: [0, -0.056, 0.004], rot: [Math.PI / 2, 0, 0], size: [0.007, 0.004, 0.007], color: '#CBD5E1', roughness: 0.2, metalness: 0.9, partRole: 'trim' }
    ]
  }),

  door_with_handle: makeBlueprint({
    id: 'door_with_handle',
    name: 'Kol ve Kasalı Ahşap Kapı',
    defaultSurface: WORLD_SURFACE_GROUND,
    defaultMountY: 0,
    interactive: true,
    interactionType: 'open_door',
    dimensionsM: [0.94, 2.08, 0.08],
    notesTr: '94×208×8 cm kapı kasası, oymalı çift göbek paneli, pirinç rozet ve hareketli kapı kolu.',
    parts: [
      { shape: 'box', pos: [-0.45, 1.04, 0], size: [0.07, 2.08, 0.09], color: '#451A03', roughness: 0.68, partRole: 'support' },
      { shape: 'box', pos: [0.45, 1.04, 0], size: [0.07, 2.08, 0.09], color: '#451A03', roughness: 0.68, partRole: 'support' },
      { shape: 'box', pos: [0, 2.05, 0], size: [0.97, 0.07, 0.09], color: '#451A03', roughness: 0.68, partRole: 'support' },
      { shape: 'roundedBox', pos: [0, 1.01, 0], size: [0.84, 2.00, 0.055], color: '#78350F', roughness: 0.56, partRole: 'body' },
      { shape: 'box', pos: [0, 1.48, 0.032], size: [0.58, 0.62, 0.016], color: '#92400E', roughness: 0.52, partRole: 'trim' },
      { shape: 'box', pos: [0, 0.60, 0.032], size: [0.58, 0.68, 0.016], color: '#92400E', roughness: 0.52, partRole: 'trim' },
      { shape: 'cylinder', pos: [0.30, 0.98, 0.036], rot: [Math.PI / 2, 0, 0], size: [0.068, 0.016, 0.068], color: '#D4AF37', roughness: 0.22, metalness: 0.92, partRole: 'trim' },
      { shape: 'cylinder', pos: [0.30, 0.98, 0.068], rot: [Math.PI / 2, 0, 0], size: [0.022, 0.055, 0.022], color: '#EAB308', roughness: 0.20, metalness: 0.92, partRole: 'handle', anim: 'turn_handle' },
      { shape: 'roundedBox', pos: [0.23, 0.98, 0.092], size: [0.14, 0.024, 0.026], color: '#FACC15', roughness: 0.18, metalness: 0.94, partRole: 'handle', anim: 'turn_handle' }
    ]
  }),

  wall_speaker_intercom: makeBlueprint({
    id: 'wall_speaker_intercom',
    name: 'Duvar Anons Hoparlörü',
    defaultSurface: WORLD_SURFACE_WALL,
    defaultMountY: 1.98,
    interactive: false,
    dimensionsM: [0.34, 0.22, 0.06],
    notesTr: '34×22×6 cm duvara monte anons hoparlörü, yatay akustik ızgaralar ve yanıp sönen LED uyarı ışığı.',
    parts: [
      { shape: 'roundedBox', pos: [0, 0, -0.018], size: [0.34, 0.22, 0.044], color: '#1E293B', roughness: 0.38, metalness: 0.58, partRole: 'body' },
      { shape: 'roundedBox', pos: [0, 0, 0.006], size: [0.30, 0.18, 0.014], color: '#334155', roughness: 0.42, metalness: 0.48, partRole: 'trim' },
      { shape: 'box', pos: [-0.02, 0.052, 0.015], size: [0.21, 0.016, 0.008], color: '#0F172A', roughness: 0.55, partRole: 'trim' },
      { shape: 'box', pos: [-0.02, 0.020, 0.015], size: [0.21, 0.016, 0.008], color: '#0F172A', roughness: 0.55, partRole: 'trim' },
      { shape: 'box', pos: [-0.02, -0.012, 0.015], size: [0.21, 0.016, 0.008], color: '#0F172A', roughness: 0.55, partRole: 'trim' },
      { shape: 'box', pos: [-0.02, -0.044, 0.015], size: [0.21, 0.016, 0.008], color: '#0F172A', roughness: 0.55, partRole: 'trim' },
      { shape: 'sphere', pos: [0.115, 0.045, 0.018], size: [0.022, 0.022, 0.014], color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 1.6, anim: 'pulse', partRole: 'screen' },
      { shape: 'cylinder', pos: [0.115, -0.025, 0.016], rot: [Math.PI / 2, 0, 0], size: [0.028, 0.016, 0.028], color: '#CBD5E1', roughness: 0.24, metalness: 0.85, partRole: 'button' }
    ]
  }),

  airplane_passenger_seat: makeBlueprint({
    id: 'airplane_passenger_seat',
    name: 'Uçak Yolcu Koltuğu (Yüksek Sırtlıklı)',
    defaultSurface: WORLD_SURFACE_GROUND,
    defaultMountY: 0,
    interactive: false,
    dimensionsM: [0.56, 1.14, 0.58],
    notesTr: '56×114×58 cm zemin raylı, alüminyum ayaklı, 45 cm oturma minderli, 68 cm yüksek eğimli sırtlıklı ve kanatlı beyaz başlık örtülü gerçek uçak koltuğu.',
    parts: [
      { shape: 'box', pos: [-0.21, 0.025, -0.02], size: [0.08, 0.045, 0.52], color: '#334155', roughness: 0.36, metalness: 0.78, partRole: 'support' },
      { shape: 'box', pos: [0.21, 0.025, -0.02], size: [0.08, 0.045, 0.52], color: '#334155', roughness: 0.36, metalness: 0.78, partRole: 'support' },
      { shape: 'cylinder', pos: [-0.21, 0.21, -0.04], size: [0.055, 0.36, 0.055], color: '#64748B', roughness: 0.28, metalness: 0.82, partRole: 'support' },
      { shape: 'cylinder', pos: [0.21, 0.21, -0.04], size: [0.055, 0.36, 0.055], color: '#64748B', roughness: 0.28, metalness: 0.82, partRole: 'support' },
      { shape: 'box', pos: [0, 0.38, 0.02], size: [0.52, 0.06, 0.50], color: '#CBD5E1', roughness: 0.32, metalness: 0.62, partRole: 'support' },
      { shape: 'roundedBox', pos: [0, 0.45, 0.04], size: [0.50, 0.13, 0.48], color: '#1D4ED8', roughness: 0.80, metalness: 0.03, partRole: 'body' },
      { shape: 'roundedBox', pos: [0, 0.80, -0.19], size: [0.49, 0.68, 0.13], rot: [-0.11, 0, 0], color: '#1E40AF', roughness: 0.78, metalness: 0.03, partRole: 'body' },
      { shape: 'roundedBox', pos: [-0.21, 1.02, -0.14], size: [0.09, 0.22, 0.14], rot: [-0.11, 0.16, 0], color: '#1D4ED8', roughness: 0.78, partRole: 'trim' },
      { shape: 'roundedBox', pos: [0.21, 1.02, -0.14], size: [0.09, 0.22, 0.14], rot: [-0.11, -0.16, 0], color: '#1D4ED8', roughness: 0.78, partRole: 'trim' },
      { shape: 'roundedBox', pos: [0, 1.04, -0.14], size: [0.36, 0.20, 0.045], rot: [-0.11, 0, 0], color: '#F8FAFC', roughness: 0.86, metalness: 0.02, partRole: 'trim' },
      { shape: 'roundedBox', pos: [-0.265, 0.62, 0.02], size: [0.075, 0.055, 0.42], color: '#0F172A', roughness: 0.42, metalness: 0.35, partRole: 'support' },
      { shape: 'roundedBox', pos: [0.265, 0.62, 0.02], size: [0.075, 0.055, 0.42], color: '#0F172A', roughness: 0.42, metalness: 0.35, partRole: 'support' }
    ]
  }),

  airplane_tray_table: makeBlueprint({
    id: 'airplane_tray_table',
    name: 'Uçak Yemek / Çay Tepsi Masası',
    defaultSurface: WORLD_SURFACE_TABLETOP,
    defaultMountY: 0.58,
    interactive: false,
    dimensionsM: [0.46, 0.21, 0.32],
    notesTr: '46×32 cm katlanır uçak tepsi masası, bardak oyuğu ve çift destek kolu (diz/bel hizasında tabla yüzeyi y=0.76m).',
    parts: [
      { shape: 'roundedBox', pos: [0, 0, 0], size: [0.46, 0.026, 0.32], color: '#E2E8F0', roughness: 0.38, metalness: 0.14, partRole: 'body' },
      { shape: 'box', pos: [0, 0.015, 0], size: [0.42, 0.008, 0.28], color: '#F8FAFC', roughness: 0.42, partRole: 'trim' },
      { shape: 'torus', pos: [0.13, 0.020, -0.05], rot: [Math.PI / 2, 0, 0], size: [0.092, 0.014, 0.092], color: '#94A3B8', roughness: 0.28, metalness: 0.65, partRole: 'trim' },
      { shape: 'cylinder', pos: [-0.17, -0.09, 0.12], rot: [0.42, 0, 0], size: [0.024, 0.18, 0.024], color: '#475569', roughness: 0.3, metalness: 0.8, partRole: 'support' },
      { shape: 'cylinder', pos: [0.17, -0.09, 0.12], rot: [0.42, 0, 0], size: [0.024, 0.18, 0.024], color: '#475569', roughness: 0.3, metalness: 0.8, partRole: 'support' },
      { shape: 'box', pos: [0, -0.018, 0.14], size: [0.38, 0.018, 0.026], color: '#64748B', roughness: 0.35, metalness: 0.72, partRole: 'support' },
      { shape: 'box', pos: [0, 0.022, -0.155], size: [0.46, 0.014, 0.012], color: '#CBD5E1', roughness: 0.34, metalness: 0.3, partRole: 'trim' },
      { shape: 'box', pos: [0, 0.022, 0.155], size: [0.46, 0.014, 0.012], color: '#CBD5E1', roughness: 0.34, metalness: 0.3, partRole: 'trim' }
    ]
  }),

  tulip_tea_glass: makeBlueprint({
    id: 'tulip_tea_glass',
    name: 'İnce Belli Türk Çay Bardağı',
    defaultSurface: WORLD_SURFACE_TABLETOP,
    defaultMountY: 0.78,
    interactive: false,
    dimensionsM: [0.12, 0.14, 0.12],
    notesTr: '12×14×12 cm porselen altlık, ince belli cam gövde, kızıl çay dolumu, gümüş kaşık ve buhar.',
    parts: [
      { shape: 'cylinder', pos: [0, 0.010, 0], size: [0.12, 0.018, 0.12], radiusTop: 0.06, radiusBottom: 0.042, color: '#F8FAFC', roughness: 0.22, metalness: 0.04, partRole: 'support' },
      { shape: 'torus', pos: [0, 0.018, 0], rot: [Math.PI / 2, 0, 0], size: [0.116, 0.008, 0.116], color: '#DC2626', roughness: 0.28, partRole: 'trim' },
      { shape: 'cylinder', pos: [0, 0.040, 0], size: [0.064, 0.048, 0.064], radiusTop: 0.024, radiusBottom: 0.032, color: '#E0F2FE', roughness: 0.08, metalness: 0.15, opacity: 0.45, partRole: 'body' },
      { shape: 'cylinder', pos: [0, 0.084, 0], size: [0.064, 0.046, 0.064], radiusTop: 0.034, radiusBottom: 0.024, color: '#E0F2FE', roughness: 0.08, metalness: 0.15, opacity: 0.42, partRole: 'body' },
      { shape: 'cylinder', pos: [0, 0.056, 0], size: [0.054, 0.062, 0.054], radiusTop: 0.024, radiusBottom: 0.028, color: '#991B1B', emissive: '#7F1D1D', emissiveIntensity: 0.22, roughness: 0.10, opacity: 0.88, partRole: 'liquid' },
      { shape: 'torus', pos: [0, 0.106, 0], rot: [Math.PI / 2, 0, 0], size: [0.068, 0.006, 0.068], color: '#FDE68A', roughness: 0.18, metalness: 0.82, partRole: 'trim' },
      { shape: 'box', pos: [0.032, 0.065, 0.012], rot: [0.22, 0, -0.45], size: [0.008, 0.105, 0.006], color: '#CBD5E1', roughness: 0.16, metalness: 0.92, partRole: 'trim' },
      { shape: 'sphere', pos: [0, 0.132, 0], size: [0.026, 0.026, 0.026], color: '#FFFFFF', opacity: 0.32, anim: 'steam_rise', partRole: 'trim' }
    ]
  }),

  folded_newspaper: makeBlueprint({
    id: 'folded_newspaper',
    name: 'Katlanmış Gazete',
    defaultSurface: WORLD_SURFACE_TABLETOP,
    defaultMountY: 0.78,
    interactive: false,
    dimensionsM: [0.28, 0.03, 0.36],
    notesTr: '28×3×36 cm krem renkli ikiye katlı gazete, koyu başlık şeridi, fotoğraf bloğu ve 4 distinct metin sütunu.',
    parts: [
      { shape: 'roundedBox', pos: [0, 0.008, 0], size: [0.28, 0.014, 0.36], color: '#F5F0E1', roughness: 0.86, partRole: 'body' },
      { shape: 'box', pos: [0, 0.016, 0], size: [0.276, 0.006, 0.354], color: '#FAF6EB', roughness: 0.88, partRole: 'body' },
      { shape: 'box', pos: [0, 0.021, -0.125], size: [0.24, 0.004, 0.048], color: '#1E293B', roughness: 0.65, partRole: 'screen' },
      { shape: 'box', pos: [-0.062, 0.021, -0.02], size: [0.115, 0.004, 0.118], color: '#64748B', roughness: 0.58, partRole: 'screen' },
      { shape: 'box', pos: [0.068, 0.021, -0.04], size: [0.098, 0.004, 0.018], color: '#334155', roughness: 0.72, partRole: 'trim' },
      { shape: 'box', pos: [0.068, 0.021, 0.00], size: [0.098, 0.004, 0.018], color: '#475569', roughness: 0.72, partRole: 'trim' },
      { shape: 'box', pos: [-0.062, 0.021, 0.095], size: [0.112, 0.004, 0.068], color: '#94A3B8', roughness: 0.74, partRole: 'trim' },
      { shape: 'box', pos: [0.068, 0.021, 0.095], size: [0.098, 0.004, 0.068], color: '#94A3B8', roughness: 0.74, partRole: 'trim' }
    ]
  })
});

function normLookupId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getMeasuredArchetype(rawId) {
  const id = normLookupId(rawId);
  if (!id) return null;
  if (ARCHETYPES[id]) return JSON.parse(JSON.stringify({ ...ARCHETYPES[id], id }));
  if (/(wall_light_switch|light_switch|lamba_anahtar|elektrik_anahtar|isik_dugme|switch_panel)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.wall_light_switch, id }));
  }
  if (/(doorbell|kapi_zil|zil_panel|zil_buton|bell_button|buzzer)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.doorbell_panel, id }));
  }
  if (/(door_with_handle|wooden_door|ahsap_kapi|kapi_kol)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.door_with_handle, id }));
  }
  if (/(speaker_panel|wall_speaker|intercom|hoparlor|anons_panel|pa_speaker)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.wall_speaker_intercom, id }));
  }
  if (/(airplane_passenger_seat|airline_seat|aircraft_seat|ucak_koltug)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.airplane_passenger_seat, id }));
  }
  if (/(airplane_tray_table|tray_table|tepsi_masa|yemek_tepsi)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.airplane_tray_table, id }));
  }
  if (/(tulip_tea_glass|tea_cup|tea_glass|cay_bardag|cay_fincan)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.tulip_tea_glass, id }));
  }
  if (/(folded_newspaper|newspaper_prop|newspaper|gazete)/i.test(id)) {
    return JSON.parse(JSON.stringify({ ...ARCHETYPES.folded_newspaper, id }));
  }
  return null;
}

function resolveDefaultMountForProp(rawId, rawSurface = '', rawY = null) {
  const id = normLookupId(rawId);
  const arch = getMeasuredArchetype(id);
  const explicitSurf = String(rawSurface || '').trim().toLowerCase();
  const yNum = rawY != null && Number.isFinite(Number(rawY)) ? Number(rawY) : null;

  if (arch) {
    const surface = explicitSurf && explicitSurf !== 'ground'
      ? explicitSurf
      : arch.defaultSurface;
    if (arch.defaultSurface === WORLD_SURFACE_WALL) {
      return { surface: WORLD_SURFACE_WALL, y: yNum != null && yNum >= 0.7 ? yNum : arch.defaultMountY };
    }
    if (arch.defaultSurface === WORLD_SURFACE_TABLETOP) {
      return { surface: WORLD_SURFACE_TABLETOP, y: yNum != null && yNum >= 0.45 ? yNum : arch.defaultMountY };
    }
    return { surface, y: yNum != null ? yNum : arch.defaultMountY };
  }

  if (/(switch|anahtar|doorbell|zil|intercom|speaker|hoparlor|clock|saat|painting|tablo|mirror|ayna|sign|tabela|sconce|poster|frame|cerceve)/i.test(id)) {
    return {
      surface: WORLD_SURFACE_WALL,
      y: yNum != null && yNum >= 0.7 ? yNum : (/(speaker|intercom|hoparlor|clock|saat)/i.test(id) ? 1.96 : 1.34)
    };
  }
  if (/(tray_table|tepsi|tea|cay|coffee|kahve|cup|fincan|mug|kupa|glass|bardak|plate|tabak|newspaper|gazete|book|kitap|laptop)/i.test(id)) {
    return {
      surface: WORLD_SURFACE_TABLETOP,
      y: yNum != null && yNum >= 0.45 ? yNum : 0.76
    };
  }
  return {
    surface: explicitSurf || WORLD_SURFACE_GROUND,
    y: yNum != null ? yNum : 0
  };
}

function detectStackedParts(parts = []) {
  if (!Array.isArray(parts) || parts.length < 3) return false;
  const buckets = new Map();
  for (const p of parts) {
    if (!p || !Array.isArray(p.pos)) continue;
    const key = [
      Math.round((Number(p.pos[0]) || 0) / 0.015),
      Math.round((Number(p.pos[1]) || 0) / 0.015),
      Math.round((Number(p.pos[2]) || 0) / 0.015)
    ].join('|');
    const cnt = (buckets.get(key) || 0) + 1;
    if (cnt >= 3) return true;
    buckets.set(key, cnt);
  }
  return false;
}

function validateAndRepairMeasuredBlueprint(bp, itemMeta = {}) {
  const rawId = normLookupId((bp && bp.id) || (itemMeta && itemMeta.id) || 'custom_prop');
  const arch = getMeasuredArchetype(rawId);
  const rawParts = (bp && Array.isArray(bp.parts)) ? bp.parts : [];
  const bounds = computePartsBoundsM(rawParts);

  const isSeatLike = /(seat|chair|koltuk|sandalye|armchair|throne|sofa|couch)/i.test(`${rawId} ${(bp && bp.name) || ''}`);
  const missingBackrest = isSeatLike && bounds.maxY < 0.72;
  const stacked = detectStackedParts(rawParts);

  if (arch && (missingBackrest || stacked || rawParts.length < 4)) {
    return arch;
  }
  if (!rawParts.length && arch) {
    return arch;
  }

  let fixedParts = rawParts.map((p) => ({ ...p }));
  if (stacked) {
    // Spread degenerate overlapping parts cleanly vertically/horizontally so nothing z-fights
    fixedParts = fixedParts.map((p, idx) => {
      const pos = Array.isArray(p.pos) ? [...p.pos] : [0, 0, 0];
      pos[1] = round3((Number(pos[1]) || 0) + idx * 0.045);
      return { ...p, pos };
    });
  }
  if (missingBackrest) {
    fixedParts.push({
      shape: 'roundedBox',
      pos: [0, 0.80, -0.20],
      size: [0.50, 0.68, 0.12],
      rot: [-0.10, 0, 0],
      color: '#1E40AF',
      roughness: 0.78,
      metalness: 0.03,
      partRole: 'body'
    });
  }

  const annotated = annotatePartsMeasurements(fixedParts);
  const finalBounds = computePartsBoundsM(annotated);
  const mount = resolveDefaultMountForProp(rawId, (bp && bp.placement) || (itemMeta && itemMeta.mountSocket), itemMeta && itemMeta.y);
  return {
    ...(bp || {}),
    id: rawId,
    name: String((bp && bp.name) || (itemMeta && itemMeta.labelTr) || rawId).slice(0, 64),
    placement: (mount.surface === WORLD_SURFACE_WALL)
      ? 'floating'
      : (mount.surface === WORLD_SURFACE_TABLETOP ? 'tabletop' : ((bp && bp.placement) || 'ground')),
    defaultSurface: mount.surface,
    defaultMountY: mount.y,
    scale: Number(bp && bp.scale) || 1.0,
    dimensionsM: (Array.isArray(bp && bp.dimensionsM) && bp.dimensionsM.length >= 3)
      ? bp.dimensionsM.map((n) => round3(Math.max(0.01, Number(n) || 0.1)))
      : finalBounds.dimensionsM,
    parts: annotated
  };
}

module.exports = {
  ARCHETYPES,
  computePartsBoundsM,
  annotatePartsMeasurements,
  getMeasuredArchetype,
  resolveDefaultMountForProp,
  detectStackedParts,
  validateAndRepairMeasuredBlueprint
};
