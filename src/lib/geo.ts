import type { Territory, TerritoryGeometry } from "@/types/map";

type LngLat = [number, number];

function pointInRing(point: LngLat, ring: number[][]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygonRings(point: LngLat, rings: number[][][]): boolean {
  const [outer, ...holes] = rings;
  if (!outer || !pointInRing(point, outer)) return false;
  return !holes.some((hole) => pointInRing(point, hole));
}

export function pointInPolygon(point: LngLat, geometry: TerritoryGeometry): boolean {
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.some((rings) => pointInPolygonRings(point, rings));
  }
  return pointInPolygonRings(point, geometry.coordinates);
}

export function routeCrossesTerritories(
  coordinates: LngLat[],
  territories: Territory[],
  minDanger = 4
): string[] {
  const names = new Set<string>();
  // Amostra pontos ao longo da rota a cada ~3 segmentos (suficiente para polígonos de bairro).
  for (let i = 0; i < coordinates.length; i += 3) {
    for (const territory of territories) {
      if (territory.nivelPerigo >= minDanger && pointInPolygon(coordinates[i], territory.geometry)) {
        names.add(territory.nome);
      }
    }
  }
  return Array.from(names);
}

export function haversineKm(a: LngLat, b: LngLat): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
