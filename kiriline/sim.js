// Kiri Line — Shared Railway Graph & Deterministic Simulation Engine
// Works both in browser (window.KiriSim) and Node.js (ESM/CommonJS)

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KiriSim = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function cubicPoint(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    const a = mt2 * mt;
    const b = 3 * mt2 * t;
    const c = 3 * mt * t2;
    const d = t2 * t;
    return {
      x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
      y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
    };
  }

  function cubicDeriv(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    return {
      x: 3 * mt * mt * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
      y: 3 * mt * mt * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
    };
  }

  function buildEdgeGeometry(level, edge) {
    const a = level.nodes[edge.a];
    const b = level.nodes[edge.b];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const handle = edge.curve !== undefined ? edge.curve : 0.34;

    const p0 = { x: a.x, y: a.y };
    const p3 = { x: b.x, y: b.y };

    let p1, p2;
    if (edge.c1 && edge.c2) {
      p1 = { x: edge.c1[0], y: edge.c1[1] };
      p2 = { x: edge.c2[0], y: edge.c2[1] };
    } else {
      const angA = edge.angA !== undefined ? (edge.angA * Math.PI) / 180 : Math.atan2(dy, dx);
      const angB = edge.angB !== undefined ? (edge.angB * Math.PI) / 180 : Math.atan2(-dy, -dx);
      const hA = (edge.hA !== undefined ? edge.hA : handle) * dist;
      const hB = (edge.hB !== undefined ? edge.hB : handle) * dist;
      p1 = { x: p0.x + Math.cos(angA) * hA, y: p0.y + Math.sin(angA) * hA };
      p2 = { x: p3.x + Math.cos(angB) * hB, y: p3.y + Math.sin(angB) * hB };
    }

    const SAMPLES = 48;
    const pts = [];
    const cumLen = [0];
    let total = 0;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES;
      const pt = cubicPoint(p0, p1, p2, p3, t);
      const dr = cubicDeriv(p0, p1, p2, p3, t);
      const ang = Math.atan2(dr.y, dr.x);
      if (i > 0) {
        total += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
        cumLen.push(total);
      }
      pts.push({ x: pt.x, y: pt.y, ang, t });
    }

    return {
      id: edge.id,
      a: edge.a,
      b: edge.b,
      bridge: !!edge.bridge,
      tunnel: !!edge.tunnel,
      p0, p1, p2, p3,
      pts,
      cumLen,
      length: total,
    };
  }

  function sampleEdgeAt(geom, s, dir) {
    // s in [0, geom.length], dir: +1 means a->b, -1 means b->a
    const clamped = Math.max(0, Math.min(geom.length, s));
    const distFromA = dir === 1 ? clamped : geom.length - clamped;
    const cum = geom.cumLen;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= distFromA) lo = mid;
      else hi = mid;
    }
    const segLen = cum[hi] - cum[lo] || 1;
    const frac = (distFromA - cum[lo]) / segLen;
    const pA = geom.pts[lo];
    const pB = geom.pts[hi];
    const x = pA.x + (pB.x - pA.x) * frac;
    const y = pA.y + (pB.y - pA.y) * frac;
    let ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
    if (dir === -1) ang += Math.PI;
    return { x, y, ang };
  }

  function createSimulation(level) {
    const edgesById = {};
    const edges = level.edges.map((e, idx) => {
      const id = e.id || ('e' + idx);
      const geom = buildEdgeGeometry(level, Object.assign({ id }, e));
      edgesById[id] = geom;
      return geom;
    });

    // Build adjacency per node
    const nodeEdges = {};
    for (const nid of Object.keys(level.nodes)) {
      nodeEdges[nid] = [];
    }
    for (const e of edges) {
      nodeEdges[e.a].push(e.id);
      nodeEdges[e.b].push(e.id);
    }

    // Interactive states
    const switches = {};
    const semaphores = {};
    for (const [nid, node] of Object.entries(level.nodes)) {
      if (node.type === 'switch') {
        switches[nid] = node.initial || 0; // 0 -> branch0, 1 -> branch1
      } else if (node.type === 'semaphore') {
        semaphores[nid] = node.initial !== undefined ? node.initial : 1; // 1 = GO, 0 = HOLD
      }
    }

    // Mailbags on edges
    const mailbags = (level.mailbags || []).map((m, idx) => {
      const geom = edgesById[m.edge];
      const pos = sampleEdgeAt(geom, (m.t !== undefined ? m.t : 0.5) * geom.length, 1);
      return {
        id: m.id || ('m' + idx),
        edge: m.edge,
        t: m.t !== undefined ? m.t : 0.5,
        s: (m.t !== undefined ? m.t : 0.5) * geom.length,
        x: pos.x,
        y: pos.y,
        collected: false,
        color: m.color || null, // null = any train can pick up
      };
    });

    // Trains
    const trains = level.trains.map((tr, idx) => {
      const geom = edgesById[tr.edge];
      const dir = tr.dir || 1;
      const startS = tr.startS || 0;
      const pose = sampleEdgeAt(geom, startS, dir);
      return {
        id: tr.id || ('t' + idx),
        name: tr.name || ('Car ' + (idx + 1)),
        color: tr.color, // 'amber' | 'jade' | 'coral'
        dest: tr.dest,
        edge: tr.edge,
        dir,
        s: startS,
        baseSpeed: tr.speed || 92,
        speed: 0,
        delay: tr.delay || 0,
        state: 'waiting', // 'waiting' | 'running' | 'held' | 'arrived' | 'crashed'
        heldBy: null,
        x: pose.x,
        y: pose.y,
        ang: pose.ang,
        trail: [],
      };
    });

    const state = {
      level,
      edges,
      edgesById,
      nodeEdges,
      switches,
      semaphores,
      mailbags,
      trains,
      time: 0,
      phase: 'planning', // 'planning' | 'running' | 'won' | 'failed'
      failReason: null,
      events: [],
    };

    return state;
  }

  function getNextEdge(state, nodeId, incomingEdgeId) {
    const node = state.level.nodes[nodeId];
    if (!node) return null;

    if (node.type === 'switch') {
      if (incomingEdgeId === node.trunk) {
        const sw = state.switches[nodeId] || 0;
        return sw === 0 ? node.branch0 : node.branch1;
      }
      if (incomingEdgeId === node.branch0 || incomingEdgeId === node.branch1) {
        return node.trunk;
      }
      return null;
    }

    if (node.type === 'pass' || node.type === 'semaphore' || node.type === 'station') {
      const connected = state.nodeEdges[nodeId] || [];
      if (connected.length === 2) {
        return connected[0] === incomingEdgeId ? connected[1] : connected[0];
      }
      // If a station is a through-station with explicit links or dead-end
      return null;
    }

    return null;
  }

  function toggleSwitch(state, nodeId) {
    if (!(nodeId in state.switches)) return false;
    state.switches[nodeId] = state.switches[nodeId] === 0 ? 1 : 0;
    state.events.push({ type: 'switch', nodeId, value: state.switches[nodeId], time: state.time });
    return true;
  }

  function toggleSemaphore(state, nodeId) {
    if (!(nodeId in state.semaphores)) return false;
    state.semaphores[nodeId] = state.semaphores[nodeId] === 1 ? 0 : 1;
    state.events.push({ type: 'semaphore', nodeId, value: state.semaphores[nodeId], time: state.time });
    return true;
  }

  function startDispatch(state) {
    if (state.phase !== 'planning') return;
    state.phase = 'running';
    state.events.push({ type: 'dispatch', time: state.time });
  }

  function stepSimulation(state, dt) {
    if (state.phase !== 'running') return;
    state.time += dt;

    for (const tr of state.trains) {
      if (tr.state === 'arrived' || tr.state === 'crashed') continue;

      if (tr.state === 'waiting') {
        if (state.time >= tr.delay) {
          tr.state = 'running';
          tr.speed = tr.baseSpeed;
          state.events.push({ type: 'depart', trainId: tr.id, time: state.time });
        } else {
          continue;
        }
      }

      const geom = state.edgesById[tr.edge];
      const nextNodeId = tr.dir === 1 ? geom.b : geom.a;
      const nextNode = state.level.nodes[nextNodeId];

      // Check semaphore hold just before entering a semaphore node
      const distToNode = geom.length - tr.s;
      if (nextNode && nextNode.type === 'semaphore' && state.semaphores[nextNodeId] === 0 && distToNode <= 26) {
        tr.state = 'held';
        tr.heldBy = nextNodeId;
        tr.speed = 0;
        const holdS = Math.max(0, geom.length - 22);
        if (tr.s < holdS) tr.s = Math.min(holdS, tr.s + tr.baseSpeed * dt);
        const pose = sampleEdgeAt(geom, tr.s, tr.dir);
        tr.x = pose.x;
        tr.y = pose.y;
        tr.ang = pose.ang;
        continue;
      } else if (tr.state === 'held') {
        tr.state = 'running';
        tr.heldBy = null;
        tr.speed = tr.baseSpeed;
      }

      // Advance along edge
      let remaining = tr.baseSpeed * dt;
      while (remaining > 0 && tr.state === 'running') {
        const curGeom = state.edgesById[tr.edge];
        const leftOnEdge = curGeom.length - tr.s;
        if (remaining < leftOnEdge) {
          tr.s += remaining;
          remaining = 0;
        } else {
          remaining -= leftOnEdge;
          const arrivedNodeId = tr.dir === 1 ? curGeom.b : curGeom.a;
          const arrivedNode = state.level.nodes[arrivedNodeId];

          // Did we reach our destination station?
          if (arrivedNode && arrivedNode.type === 'station' && arrivedNodeId === tr.dest) {
            tr.s = curGeom.length;
            tr.state = 'arrived';
            tr.speed = 0;
            const pose = sampleEdgeAt(curGeom, tr.s, tr.dir);
            tr.x = pose.x;
            tr.y = pose.y;
            tr.ang = pose.ang;
            state.events.push({ type: 'arrive', trainId: tr.id, nodeId: arrivedNodeId, time: state.time });
            remaining = 0;
            break;
          }

          // Did we reach the WRONG terminal station?
          const nextEdgeId = getNextEdge(state, arrivedNodeId, tr.edge);
          if (!nextEdgeId) {
            tr.s = curGeom.length;
            tr.state = 'crashed';
            tr.speed = 0;
            state.phase = 'failed';
            if (arrivedNode && arrivedNode.type === 'station') {
              state.failReason = `${tr.name} docked at ${arrivedNode.label || arrivedNodeId} instead of ${state.level.nodes[tr.dest].label || tr.dest}.`;
            } else {
              state.failReason = `${tr.name} ran into a dead-end buffer.`;
            }
            state.events.push({ type: 'fail', reason: state.failReason, time: state.time });
            remaining = 0;
            break;
          }

          // Transition onto next edge
          const nextGeom = state.edgesById[nextEdgeId];
          tr.edge = nextEdgeId;
          tr.dir = nextGeom.a === arrivedNodeId ? 1 : -1;
          tr.s = 0;
        }
      }

      if (tr.state === 'running') {
        const curGeom = state.edgesById[tr.edge];
        const pose = sampleEdgeAt(curGeom, tr.s, tr.dir);
        tr.x = pose.x;
        tr.y = pose.y;
        tr.ang = pose.ang;
      }

      // Check mailbag pickup
      for (const m of state.mailbags) {
        if (m.collected) continue;
        if (m.color && m.color !== tr.color) continue;
        const d = Math.hypot(tr.x - m.x, tr.y - m.y);
        if (d < 22) {
          m.collected = true;
          state.events.push({ type: 'mailbag', mailbagId: m.id, trainId: tr.id, time: state.time });
        }
      }
    }

    if (state.phase !== 'running') return;

    // Check train-to-train collisions (both active/held/waiting-on-track)
    for (let i = 0; i < state.trains.length; i++) {
      const a = state.trains[i];
      if (a.state === 'arrived' || a.state === 'waiting') continue;
      for (let j = i + 1; j < state.trains.length; j++) {
        const b = state.trains[j];
        if (b.state === 'arrived' || b.state === 'waiting') continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 28) {
          a.state = 'crashed';
          b.state = 'crashed';
          state.phase = 'failed';
          state.failReason = `${a.name} and ${b.name} collided on the line.`;
          state.events.push({ type: 'fail', reason: state.failReason, time: state.time });
          return;
        }
      }
    }

    // Check victory
    if (state.trains.every((t) => t.state === 'arrived')) {
      state.phase = 'won';
      state.events.push({ type: 'win', time: state.time });
    }
  }

  return {
    buildEdgeGeometry,
    sampleEdgeAt,
    createSimulation,
    toggleSwitch,
    toggleSemaphore,
    startDispatch,
    stepSimulation,
  };
});
