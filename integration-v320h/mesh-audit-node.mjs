import {Vector3} from '../.vite-v319/deps/three.js';
import {joints} from '../ragdoll-spec-v318.mjs';

const adjacent = new Map();
for (const {a, b} of joints) {
  if (!adjacent.has(a)) adjacent.set(a, new Set());
  if (!adjacent.has(b)) adjacent.set(b, new Set());
  adjacent.get(a).add(b);
  adjacent.get(b).add(a);
}

const segment = (start, end) => new Vector3().subVectors(end, start);
const cross = (first, second) => new Vector3().crossVectors(first, second);

function intersects(first, second) {
  const edges = points => points.map((point, index) => segment(point, points[(index + 1) % 3]));
  const aEdges = edges(first);
  const bEdges = edges(second);
  const aNormal = cross(aEdges[0], aEdges[1]).normalize();
  const bNormal = cross(bEdges[0], bEdges[1]).normalize();
  if (!aNormal.lengthSq() || !bNormal.lengthSq()) return false;
  const axes = [aNormal, bNormal, ...aEdges.flatMap(edge => bEdges.map(other => cross(edge, other)))];
  if (cross(aNormal, bNormal).lengthSq() < 1e-16) {
    axes.push(...aEdges.map(edge => cross(aNormal, edge)), ...bEdges.map(edge => cross(bNormal, edge)));
  }
  return axes.every(axis => {
    const length = axis.length();
    if (length < 1e-14) return true;
    const a = first.map(point => point.dot(axis));
    const b = second.map(point => point.dot(axis));
    return Math.max(Math.min(...a), Math.min(...b)) <= Math.min(Math.max(...a), Math.max(...b)) + length * 1e-8;
  });
}

export function createMeshAudit(parts, mapping) {
  const mapped = new Map(mapping.map(({bone, id}) => [bone, id]));
  // One rigid shell spans both segments. Partition once in the neutral pose.
  const center = id => mapping.find(entry => entry.id === id).bone.getWorldPosition(new Vector3());
  const hips = center('pelvis'), chest = center('torso');
  function owner(bone) {
    for (let node = bone; node; node = node.parent) {
      if (mapped.has(node)) return mapped.get(node);
    }
    return 'pelvis';
  }
  const triangles = [];
  const supports = new Map();
  for (const {m, points, idx} of parts) {
    const {skinIndex, skinWeight} = m.geometry.attributes;
    const influences = points.map((point, index) => {
      const weights = new Map();
      if (m.isSkinnedMesh) {
        for (let slot = 0; slot < 4; slot++) {
          const id = owner(m.skeleton.bones[skinIndex.getComponent(index, slot)]);
          weights.set(id, (weights.get(id) ?? 0) + skinWeight.getComponent(index, slot));
        }
      } else weights.set(owner(m), 1);
      const id = /^Hand[LR]/.test(m.name) ? 'hand'+m.name[4] : [...weights].sort((first, second) => second[1] - first[1])[0][0];
      if (/^(hand|foot)[LR]$/.test(id)) {
        if (!supports.has(id)) supports.set(id, []);
        supports.get(id).push({point, previous: new Vector3()});
      }
      return weights;
    });
    for (let index = 0; index < idx.length; index += 3) {
      const indices = [idx[index], idx[index + 1], idx[index + 2]];
      const weights = new Map();
      for (const vertex of indices) for (const [id, weight] of influences[vertex]) {
        weights.set(id, (weights.get(id) ?? 0) + weight);
      }
      let id = [...weights].sort((first, second) => second[1] - first[1])[0][0];
      if (id === 'pelvis' && /^Torso/.test(m.name)) {
        const centroid = indices.reduce((v,k)=>v.add(points[k]),new Vector3()).divideScalar(3);
        if (centroid.distanceTo(chest)<centroid.distanceTo(hips)) id='torso';
      }
      triangles.push({id, mesh: m, indices, points: indices.map(vertex => points[vertex])});
    }
  }
  const groups = new Map();
  for (const triangle of triangles) {
    if (!groups.has(triangle.id)) groups.set(triangle.id, []);
    groups.get(triangle.id).push(triangle);
  }
  const pairs = [...groups].flatMap(([id, triangles], index, entries) => entries.slice(index + 1)
    .filter(([other]) => !adjacent.get(id)?.has(other))
    .map(([other, candidates]) => ({bones: [id, other], triangles, candidates})));
  let previousFrame = -2;
  const worldPoint = new Vector3();
  return (frame, offset) => {
    for (const triangle of triangles) {
      const [first, second, third] = triangle.points;
      for (const axis of ['x', 'y', 'z']) {
        triangle['min' + axis] = Math.min(first[axis], second[axis], third[axis]);
        triangle['max' + axis] = Math.max(first[axis], second[axis], third[axis]);
      }
    }
    for (const group of groups.values()) group.sort((first, second) => first.minx - second.minx);
    const intersections = [];
    for (const {bones, triangles, candidates} of pairs) {
      let count = 0;
      let start = 0;
      for (const triangle of triangles) {
        while (start < candidates.length && candidates[start].maxx < triangle.minx) start++;
        for (let index = start; index < candidates.length; index++) {
          const other = candidates[index];
          if (other.minx > triangle.maxx) break;
          if (other.maxx < triangle.minx || other.maxy < triangle.miny || other.miny > triangle.maxy
              || other.maxz < triangle.minz || other.minz > triangle.maxz) continue;
          if (triangle.mesh === other.mesh && triangle.indices.some(vertex => other.indices.includes(vertex))) continue;
          if (intersects(triangle.points, other.points)) count++;
        }
      }
      if (count) intersections.push({bones, trianglePairs: count});
    }
    const support = {};
    for (const [id, vertices] of supports) {
      let contacts = 0;
      let continuingContacts = 0;
      let slip = 0;
      let clearance = Infinity;
      for (const {point, previous} of vertices) {
        worldPoint.copy(point).add(offset);
        clearance = Math.min(clearance, worldPoint.y);
        if (worldPoint.y <= .003) {
          contacts++;
          if (frame === previousFrame + 1 && previous.y <= .003) {
            continuingContacts++;
            slip = Math.max(slip, Math.hypot(worldPoint.x - previous.x, worldPoint.z - previous.z));
          }
        }
        previous.copy(worldPoint);
      }
      support[id] = {contacts, continuingContacts, slip, clearance};
    }
    previousFrame = frame;
    return {intersections, support};
  };
}

