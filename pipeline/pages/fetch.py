"""iNaturalist's monthly open-data file -> DATA/insects.parquet (one row per insect record, with its page and species)
and DATA/plants.parquet (people who photographed each plant genus on each page, by year).

One 14 GB file instead of hundreds of thousands of API calls. The download runs in 16 parallel ranges.
  python3 pipeline/pages/fetch.py
"""
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import duckdb
import h3

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.pages.config import BOX, DATA, MAX_BLUR_M, RES, SHARED  # noqa: E402

BUCKET = "https://inaturalist-open-data.s3.amazonaws.com/"
INSECTA, PLANTAE = 47158, 47126
PARTS = 16


def download(name):
    path = SHARED / name
    size = int(urllib.request.urlopen(urllib.request.Request(BUCKET + name, method="HEAD")).headers["Content-Length"])
    if path.exists() and path.stat().st_size == size:
        return path
    tmp = path.with_suffix(".part")
    with open(tmp, "wb") as f:
        f.truncate(size)
    step = size // PARTS + 1

    def pull(start):
        end = min(start + step, size) - 1
        at = start
        for _ in range(8):  # a dropped connection resumes where it stopped
            try:
                req = urllib.request.Request(BUCKET + name, headers={"Range": f"bytes={at}-{end}"})
                with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "r+b") as f:
                    f.seek(at)
                    while chunk := r.read(1 << 20):
                        f.write(chunk)
                        at += len(chunk)
            except OSError:
                pass
            if at > end:
                return
        raise RuntimeError(f"{name}: bytes {at}-{end} kept failing")

    with ThreadPoolExecutor(PARTS) as ex:
        list(ex.map(pull, range(0, size, step)))
    tmp.replace(path)
    return path


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    taxa, obs = download("taxa.csv.gz"), download("observations.csv.gz")
    con = duckdb.connect()
    con.create_function("page", lambda lat, lng: h3.str_to_int(h3.latlng_to_cell(lat, lng, RES)),
                        ["DOUBLE", "DOUBLE"], "UBIGINT")
    con.execute(f"""CREATE TABLE taxa AS SELECT taxon_id::INT AS id, rank, name, ancestry
                    FROM read_csv('{taxa}', delim='\t', header=true, quote='', all_varchar=true)""")
    con.execute(f"COPY taxa TO '{SHARED}/taxa.parquet'")
    # Every taxon with each of its ancestors, itself included: rolls a subspecies up to its species, and so on.
    con.execute("""CREATE TABLE up AS SELECT id, unnest(string_split(ancestry, '/') || [id::VARCHAR]) AS anc
                   FROM taxa WHERE ancestry IS NOT NULL""")
    con.execute(f"""CREATE TABLE kind AS
        SELECT up.id, bool_or(anc = '{INSECTA}') AS insect,
               max(t.id) FILTER (t.rank = 'species') AS species, max(t.id) FILTER (t.rank = 'genus') AS genus
        FROM up LEFT JOIN taxa t ON t.id = try_cast(anc AS INT)
        GROUP BY up.id HAVING bool_or(anc IN ('{INSECTA}', '{PLANTAE}'))""")
    con.execute(f"""CREATE TABLE obs AS
        SELECT observer_id AS observer, latitude AS lat, longitude AS lng, insect, species, genus,
               quality_grade = 'research' AS confirmed, observed_on AS day
        FROM read_csv('{obs}', delim='\t', header=true, quote='', columns={{
            'observation_uuid': 'VARCHAR', 'observer_id': 'INT', 'latitude': 'DOUBLE', 'longitude': 'DOUBLE',
            'positional_accuracy': 'BIGINT', 'taxon_id': 'INT', 'quality_grade': 'VARCHAR', 'observed_on': 'DATE',
            'anomaly_score': 'DOUBLE'}}) o JOIN kind ON kind.id = o.taxon_id
        WHERE latitude BETWEEN {BOX['s']} AND {BOX['n']} AND longitude BETWEEN {BOX['w']} AND {BOX['e']}
          AND quality_grade IN ('research', 'needs_id') AND year(observed_on) >= 2000
          AND coalesce(positional_accuracy, 0) <= {MAX_BLUR_M}""")
    # Pages are looked up once per ~100 m spot, not once per record.
    con.execute("""CREATE TABLE spot AS SELECT la, ln, page(la, ln) AS page
                   FROM (SELECT DISTINCT round(lat, 3) AS la, round(lng, 3) AS ln FROM obs)""")
    joined = "FROM obs JOIN spot ON round(lat, 3) = la AND round(lng, 3) = ln"
    con.execute(f"COPY (SELECT page, species, observer, confirmed, day {joined} WHERE insect) TO '{DATA}/insects.parquet'")
    con.execute(f"""COPY (SELECT page, genus, year(day) AS year, count(DISTINCT observer) AS n {joined}
                    WHERE NOT insect AND confirmed AND genus IS NOT NULL GROUP BY ALL) TO '{DATA}/plants.parquet'""")
    print(con.execute(f"SELECT count(*), count(DISTINCT page) FROM '{DATA}/insects.parquet'").fetchone())


if __name__ == "__main__":
    main()
