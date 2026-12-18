"""Convert the pinned ggmapcn reference layers to GeoJSON for build-map.mjs.

Usage: python prepare.py INPUT_DIRECTORY OUTPUT_DIRECTORY
Dependencies: rdata, shapely, pycountry. Only needed when updating map geometry.
The downloaded source layers stay outside the website repository.
"""
import hashlib
import json
import sys
import warnings
from pathlib import Path

import pycountry
import rdata
from shapely.geometry import MultiLineString, MultiPolygon, Point, mapping
from shapely.geometry.polygon import orient
from shapely.strtree import STRtree

warnings.filterwarnings("ignore", message="Missing constructor")
source, destination = map(Path, sys.argv[1:])
destination.mkdir(parents=True, exist_ok=True)
checksums = {
    "countries": "f26fef994e310564338d6878521ea54f2d4970066b3a335502410bb4e7669641",
    "boundaries": "ac1d088c1ed0cd4f4f885d4fc240721556ff524bc4424b8bd9b471110a307093",
}

def read_layer(name):
    path = source / f"world_{name}.rda"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == checksums[name], "Unexpected source version"
    return rdata.read_rda(path)[name]

def write_layer(name, features):
    (destination / f"{name}.geojson").write_text(json.dumps(
        {"type": "FeatureCollection", "features": features}, separators=(",", ":")))

countries = []
land_geometries = []
for _, row in read_layer("countries").iterrows():
    iso = pycountry.countries.get(alpha_3=row.SOC)
    code = iso.alpha_2 if iso else ""
    if code == "AQ":
        continue
    geometry = MultiPolygon([(polygon[0], polygon[1:]) for polygon in row.geom])
    if code == "CN":
        # Check reference geometry before any display-scale simplification.
        for point in [(121, 23.7), (109.7, 19.2), (79.3, 35.1), (94.5, 28.3), (123.47797, 25.74525)]:
            assert geometry.covers(Point(point)), f"China reference is missing {point}"
        assert geometry.bounds[1] < 4, "Missing southern islands"
    # Retain every island; simplify vertices by much less than a display pixel.
    geometry = geometry.simplify(0.025, preserve_topology=True)
    land_geometries.append(geometry)
    # D3 expects clockwise exterior rings for polygons smaller than a hemisphere.
    polygons = [geometry] if geometry.geom_type == "Polygon" else geometry.geoms
    geometry = MultiPolygon([orient(polygon, sign=-1) for polygon in polygons])
    # Keep Kashmir and unassigned areas neutral rather than assigning visit fills.
    neutral = "克什米尔" in row.FCNAME or row.SOC == "A"
    countries.append({"type": "Feature", "properties": {
        "code": "" if neutral else code, "neutral": neutral,
    }, "geometry": mapping(geometry)})
write_layer("countries", countries)

boundaries = []
land = STRtree(land_geometries)
for _, row in read_layer("boundaries").iterrows():
    geometry = MultiLineString(row.geom).simplify(0.025, preserve_topology=True)
    boundaries.append({"type": "Feature", "properties": {
        "type": row.Type,
        "maritime": len(land.query(geometry, predicate="dwithin", distance=0.025)) == 0,
    }, "geometry": mapping(geometry)})
write_layer("boundaries", boundaries)
print(f"Prepared {len(countries)} land features and {len(boundaries)} boundary features.")
