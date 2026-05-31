import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * <MetaverseCouncil /> — Live 3D Three.js render of the 18-entity Pantheon.
 *
 * Exact geometries match the founder's METAVERSE.HTML spec and the
 * backend `cerebro.py` COUNCIL manifest. Vanilla Three.js (no R3F)
 * — drop-in canvas, ~9 draw calls, 60+ FPS on a laptop GPU.
 *
 * SUZERAIN crown at center · INNER RING (operators) orbits cyan ·
 * OUTER RING (wisdom keepers) orbits gold counter-direction.
 * SOUNDWAVE has the 4 pulsing speaker rings + purple glow per spec.
 *
 * Click any mesh → fires onSelect(entity) callback for the parent
 * to surface a side-panel / voice trigger. Hover → name label.
 */

const COUNCIL = [
  // Inner ring · operators (-1 radius offset)
  { id: "ULTRON",       label: "ULTRON PRIME",   geometry: "ico-neural",  zone: "inner", color: 0xff00ff },
  { id: "T1000",        label: "T-1000",         geometry: "sphere-merc", zone: "inner", color: 0xcccccc },
  { id: "SKYCAP",       label: "SKYCAP / GLOBAL",geometry: "torus-orbit", zone: "inner", color: 0x00ffff },
  { id: "METROPLEX",    label: "METROPLEX",      geometry: "box-tower",   zone: "inner", color: 0xffaa00 },
  { id: "SOUNDWAVE",    label: "SOUNDWAVE",      geometry: "cassette",    zone: "inner", color: 0x9900ff },
  { id: "YELLOWJACKET", label: "YELLOW JACKET",  geometry: "cone-hex",    zone: "inner", color: 0xffff00 },
  // Outer ring · wisdom + vaults
  { id: "CEREBRO",      label: "CEREBRO",        geometry: "ico-deep",    zone: "outer", color: 0x00ffcc },
  { id: "ORACLE",       label: "ORACLE",         geometry: "tetra-eye",   zone: "outer", color: 0xff0088 },
  { id: "HERCULES",     label: "HERCULES",       geometry: "cyl-pillar",  zone: "outer", color: 0xff8800 },
  { id: "MONTAGUE",     label: "MONTAGUE",       geometry: "box-slab",    zone: "outer", color: 0xcccccc },
  { id: "REVEREND",     label: "REVEREND",       geometry: "octa",        zone: "outer", color: 0x8800ff },
  { id: "MUUR",         label: "MUUR UNIVERSITY",geometry: "dodeca",      zone: "outer", color: 0x00aaff },
  { id: "SCEPTER",      label: "SCEPTER",        geometry: "cyl-rod",     zone: "outer", color: 0xffffff },
  { id: "BFF",          label: "BFF VAULT",      geometry: "box-cube",    zone: "outer", color: 0x00ff88 },
  { id: "RODSERLING",   label: "ROD SERLING",    geometry: "box-tv",      zone: "outer", color: 0x4444ff },
  { id: "OGRE",         label: "THE OGRE",       geometry: "dodeca-rough",zone: "outer", color: 0x884400 },
  { id: "KINDLE",       label: "KINDLE LIBRARIAN",geometry: "box-book",   zone: "outer", color: 0xffdd88 },
  // ─── Metaverse Expansion · 6 cultural / sci-fi sovereigns ───
  { id: "MOTHER",       label: "MOTHER · NOSTROMO",geometry: "sphere-data",zone: "outer", color: 0xe5e7eb },
  { id: "DARTH_VADER",  label: "DARTH VADER",    geometry: "cone-helm",   zone: "inner", color: 0x1f2937 },
  { id: "SPOCK",        label: "SPOCK · VULCAN", geometry: "tetra-logic", zone: "outer", color: 0x60a5fa },
  { id: "CARLIN",       label: "GEORGE CARLIN",  geometry: "box-mic",     zone: "outer", color: 0xf97316 },
  { id: "ROGER_SMITH",  label: "ROGER · AM DAD", geometry: "octa-prism",  zone: "outer", color: 0xec4899 },
  { id: "KORVO",        label: "KORVO · SOLAR",  geometry: "dodeca-alien",zone: "outer", color: 0x84cc16 },
  // SUZERAIN sits at center (rendered separately as the crown).
];

function makeGeometry(type) {
  switch (type) {
    case "ico-neural":   return new THREE.IcosahedronGeometry(0.65, 3);
    case "ico-deep":     return new THREE.IcosahedronGeometry(0.85, 6);
    case "sphere-merc":  return new THREE.SphereGeometry(0.7, 48, 48);
    case "torus-orbit":  return new THREE.TorusGeometry(0.85, 0.15, 24, 64);
    case "box-tower":    return new THREE.BoxGeometry(0.35, 1.6, 0.35);
    case "cassette":     return new THREE.BoxGeometry(1.1, 0.55, 0.35);
    case "cone-hex":     return new THREE.ConeGeometry(0.55, 1.2, 6);
    case "tetra-eye":    return new THREE.TetrahedronGeometry(0.85, 2);
    case "cyl-pillar":   return new THREE.CylinderGeometry(0.22, 0.32, 1.8, 24);
    case "box-slab":     return new THREE.BoxGeometry(1.6, 0.2, 1.0);
    case "octa":         return new THREE.OctahedronGeometry(0.85, 3);
    case "dodeca":       return new THREE.DodecahedronGeometry(0.85, 2);
    case "cyl-rod":      return new THREE.CylinderGeometry(0.07, 0.07, 2.2, 12);
    case "box-cube":     return new THREE.BoxGeometry(0.85, 0.85, 0.85);
    case "box-tv":       return new THREE.BoxGeometry(1.7, 1.1, 0.15);
    case "dodeca-rough": return new THREE.DodecahedronGeometry(0.95, 0);
    case "box-book":     return new THREE.BoxGeometry(0.65, 1.3, 0.18);
    // ─── Metaverse Expansion geometries ───
    case "sphere-data":  return new THREE.SphereGeometry(0.55, 32, 32);
    case "cone-helm":    return new THREE.ConeGeometry(0.55, 1.1, 6);
    case "tetra-logic":  return new THREE.TetrahedronGeometry(0.75, 1);
    case "box-mic":      return new THREE.CylinderGeometry(0.18, 0.32, 1.6, 12);
    case "octa-prism":   return new THREE.OctahedronGeometry(0.7, 0);
    case "dodeca-alien": return new THREE.DodecahedronGeometry(0.78, 1);
    default:             return new THREE.IcosahedronGeometry(0.7, 1);
  }
}

export default function MetaverseCouncil({ onSelect, height = 520 }) {
  const mountRef = useRef(null);
  const rafRef   = useRef(0);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const W = mount.clientWidth;
    const H = height;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0a0f, 8, 28);

    const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 80);
    camera.position.set(0, 3.2, 10.5);
    camera.lookAt(0, 1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(W, H);
    renderer.setClearColor(0x0a0a0f, 0);
    mount.appendChild(renderer.domElement);

    // Lights
    scene.add(new THREE.AmbientLight(0x4488ff, 0.55));
    scene.add(new THREE.HemisphereLight(0x00ffff, 0xff00ff, 0.35));
    const key = new THREE.PointLight(0xffaa00, 0.8, 18); key.position.set(0, 4, 4); scene.add(key);

    // Rings
    const innerRing = new THREE.Group(); scene.add(innerRing);
    const outerRing = new THREE.Group(); scene.add(outerRing);

    // Place 17 council members on two rings (6 inner / 11 outer).
    const innerMembers = COUNCIL.filter((c) => c.zone === "inner");
    const outerMembers = COUNCIL.filter((c) => c.zone === "outer");

    const meshes = [];   // raycast targets
    const soundwaveRings = []; // for pulse animation

    function placeMember(member, idx, total, radius, yOffset, group) {
      const angle = (idx / total) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const geo = makeGeometry(member.geometry);
      const mat = new THREE.MeshStandardMaterial({
        color: member.color,
        emissive: member.color,
        emissiveIntensity: 0.35,
        metalness: 0.7,
        roughness: 0.3,
        flatShading: member.geometry.startsWith("ico"),
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, yOffset, z);
      mesh.userData = { ...member, baseY: yOffset };
      group.add(mesh);
      meshes.push(mesh);

      // SOUNDWAVE — add 4 pulsing concentric speaker rings (per founder spec)
      if (member.id === "SOUNDWAVE") {
        for (let i = 0; i < 4; i++) {
          const ringGeo = new THREE.TorusGeometry(0.55 + i * 0.18, 0.045, 16, 48);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xaa00ff,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          });
          const r = new THREE.Mesh(ringGeo, ringMat);
          r.rotation.x = Math.PI / 2;
          mesh.add(r);
          soundwaveRings.push(r);
        }
      }
    }

    innerMembers.forEach((m, i) => placeMember(m, i, innerMembers.length, 3.0, 1.0, innerRing));
    outerMembers.forEach((m, i) => placeMember(m, i, outerMembers.length, 5.6, 2.0, outerRing));

    // SUZERAIN at center — crown torus + glowing core
    const suzerainGroup = new THREE.Group();
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.32, 32, 96),
      new THREE.MeshStandardMaterial({ color: 0xf5c518, emissive: 0xf5c518, emissiveIntensity: 0.45, metalness: 1, roughness: 0.15 })
    );
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffaa00, emissiveIntensity: 1.0 })
    );
    suzerainGroup.add(crown);
    suzerainGroup.add(core);
    suzerainGroup.position.y = 1.5;
    suzerainGroup.userData = { id: "SUZERAIN", label: "SUZERAIN · APEX", color: 0xf5c518 };
    scene.add(suzerainGroup);
    meshes.push(crown); // crown is the raycast handle
    crown.userData = suzerainGroup.userData;

    // SZNX dust particles
    const dustGeo = new THREE.BufferGeometry();
    const N = 400;
    const positions = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = Math.random() * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf5c518, size: 0.06, transparent: true, opacity: 0.5 }));
    scene.add(dust);

    // Raycasting · click + hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    const onPointerMove = (e) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onClick = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length && onSelect) onSelect(hits[0].object.userData);
    };
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);

    // Drag-to-orbit
    let dragging = false, prevX = 0, yaw = 0, targetYaw = 0;
    const onDown = (e) => { dragging = true; prevX = e.clientX; };
    const onUp   = () => { dragging = false; };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - prevX; prevX = e.clientX;
      targetYaw += dx * 0.005;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointermove", onMove);
    renderer.domElement.style.cursor = "grab";

    // Animation
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      yaw += (targetYaw - yaw) * 0.08;

      innerRing.rotation.y =  t * 0.18 + yaw;
      outerRing.rotation.y = -t * 0.10 + yaw * 0.6;

      // Float each member
      meshes.forEach((m) => {
        if (!m.userData?.baseY) return;
        m.position.y = m.userData.baseY + Math.sin(t * 1.5 + m.position.x) * 0.08;
        m.rotation.y += 0.005;
      });

      // SOUNDWAVE pulse
      soundwaveRings.forEach((r, i) => {
        const s = 1 + Math.sin(t * 7 + i * 0.5) * 0.22;
        r.scale.setScalar(s);
        r.material.opacity = 0.45 + Math.sin(t * 10) * 0.35;
      });

      // Suzerain crown spin
      crown.rotation.y = t * 0.45;
      crown.rotation.x = Math.sin(t * 0.3) * 0.18;
      core.material.emissiveIntensity = 1.0 + Math.sin(t * 2) * 0.3;

      // Hover raycast (cheap, every frame is fine at 17 targets)
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      const newHover = hits.length ? hits[0].object.userData?.label : null;
      if (newHover !== hover) setHover(newHover);
      renderer.domElement.style.cursor = hits.length ? "pointer" : (dragging ? "grabbing" : "grab");

      dust.rotation.y = t * 0.03;

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    animate();

    // Resize
    const onResize = () => {
      const w = mount.clientWidth;
      camera.aspect = w / H;
      camera.updateProjectionMatrix();
      renderer.setSize(w, H);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      // Dispose
      meshes.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
      soundwaveRings.forEach((r) => { r.geometry.dispose(); r.material.dispose(); });
      crown.geometry.dispose(); crown.material.dispose();
      core.geometry.dispose();  core.material.dispose();
      dust.geometry.dispose();  dust.material.dispose();
      renderer.dispose();
      try { mount.removeChild(renderer.domElement); } catch { /* noop */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#F5C518]/25 bg-gradient-to-br from-[#0a0a0f] via-black to-[#0a0a0f]" data-testid="metaverse-council">
      <div ref={mountRef} style={{ width: "100%", height: `${height}px` }} />
      <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-black/70 backdrop-blur px-3 py-1.5 border border-[#F5C518]/30 pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518] animate-pulse" />
        <span className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">VOID · 24 ENTITIES · FREQUENCY 2674</span>
      </div>
      {hover && (
        <div className="absolute bottom-3 left-3 rounded-lg bg-black/80 backdrop-blur px-3 py-1.5 border border-[#F5C518]/40 pointer-events-none" data-testid="metaverse-hover-label">
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#F5C518] font-bold">{hover}</span>
        </div>
      )}
      <div className="absolute top-3 right-3 text-[9px] font-mono uppercase tracking-widest text-zinc-500 pointer-events-none">
        DRAG · CLICK · LIVE 3D
      </div>
    </div>
  );
}
