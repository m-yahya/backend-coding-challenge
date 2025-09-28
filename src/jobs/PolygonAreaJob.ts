import { Job, JobContext } from "./Job";
import { Task } from "../models/Task";
import { area } from "@turf/turf";
import { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

interface PolygonAreaResult {
  area: number;
  unit: "squareMeters";
}

export class PolygonAreaJob implements Job {
  async run(task: Task, _context?: JobContext): Promise<PolygonAreaResult> {
    if (!task.geoJson) {
      throw new Error("Task is missing geoJson payload.");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(task.geoJson);
    } catch (error) {
      throw new Error("Task geoJson is not valid JSON.");
    }

    const polygonFeature = extractPolygonFeature(parsed);
    const calculatedArea = area(polygonFeature);

    if (!Number.isFinite(calculatedArea)) {
      throw new Error("Polygon area calculation produced an invalid value.");
    }

    return {
      area: calculatedArea,
      unit: "squareMeters",
    };
  }
}

function extractPolygonFeature(
  input: unknown
): Feature<Polygon | MultiPolygon> {
  if (!input || typeof input !== "object") {
    throw new Error("GeoJSON payload must be an object.");
  }

  if (isPolygonFeature(input)) {
    return input;
  }

  if (isPolygonGeometry(input)) {
    return {
      type: "Feature",
      geometry: input,
      properties: {},
    };
  }

  if (isFeatureCollection(input)) {
    const polygonCandidate = input.features.find(
      (feature) => feature?.geometry && isPolygonGeometry(feature.geometry)
    );

    if (polygonCandidate && isPolygonFeature(polygonCandidate)) {
      return polygonCandidate;
    }
  }

  throw new Error("GeoJSON must describe a Polygon or MultiPolygon geometry.");
}

function isPolygonFeature(
  value: any
): value is Feature<Polygon | MultiPolygon> {
  return (
    value?.type === "Feature" &&
    value?.geometry &&
    isPolygonGeometry(value.geometry)
  );
}

function isFeatureCollection(value: any): value is FeatureCollection {
  return Array.isArray(value?.features) && value?.type === "FeatureCollection";
}

function isPolygonGeometry(value: any): value is Polygon | MultiPolygon {
  return value?.type === "Polygon" || value?.type === "MultiPolygon";
}
