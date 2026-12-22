"""One file format for everything the journal page downloads: a short JSON label, then plain number arrays.

  bytes 0-3   "HJ1\\n"
  bytes 4-7   uint32, length of the JSON (padded with spaces so the arrays start on a multiple of 4)
  JSON        {"meta": {...}, "arrays": {name: [type, offset, count], ...}}   offsets count from the end of the JSON
  arrays      little-endian

Types: "u8", "u16", "u32", and "d16": a uint16 array stored as differences from the value before, all the low bytes
first, then all the high bytes. Sorted numbers become long runs of small bytes, which the web server's gzip squeezes
well. "d8": a uint8 array stored as differences, wrapping round at 256. Analogy: a moving box with its packing list taped on top, so the page never has to guess what is inside.
Read by src/journal/data/box.ts; test_pack.py and data/box.test.ts hold both sides to the same bytes.
"""
import json
import struct

import numpy as np

MAGIC = b"HJ1\n"
PLAIN = {"u8": "u1", "u16": "<u2", "u32": "<u4"}


def _body(kind, a):
    a = np.asarray(a)
    if kind == "d16":
        d = np.diff(a.astype(np.int64), prepend=0).astype(np.uint16)
        return (d & 255).astype("u1").tobytes() + (d >> 8).astype("u1").tobytes()
    if kind == "d8":
        return np.diff(a.astype(np.int64), prepend=0).astype(np.uint8).tobytes()
    t = np.dtype(PLAIN[kind])
    if a.size and (a.min() < 0 or a.max() > np.iinfo(t).max):
        raise ValueError(f"{kind} cannot hold {a.min()}..{a.max()}")
    return a.astype(t).tobytes()


def pack(meta, **arrays):
    """arrays: name=(type, values)."""
    at, index, bodies = 0, {}, []
    for name, (kind, a) in arrays.items():
        b = _body(kind, np.ravel(a))
        index[name] = [kind, at, int(np.size(a))]
        b += b"\0" * (-len(b) % 4)
        at += len(b)
        bodies.append(b)
    head = json.dumps({"meta": meta, "arrays": index}, separators=(",", ":"), ensure_ascii=False).encode()
    head += b" " * (-len(head) % 4)
    return MAGIC + struct.pack("<I", len(head)) + head + b"".join(bodies)


def unpack(raw):
    if raw[:4] != MAGIC:
        raise ValueError("not a journal file")
    n = struct.unpack("<I", raw[4:8])[0]
    head, body = json.loads(raw[8:8 + n]), raw[8 + n:]
    out = {}
    for name, (kind, at, count) in head["arrays"].items():
        if kind == "d16":
            lo, hi = (np.frombuffer(body, "u1", count, at + k * count).astype(np.uint16) for k in (0, 1))
            out[name] = np.cumsum(lo | hi << 8, dtype=np.uint16)
        elif kind == "d8":
            out[name] = np.cumsum(np.frombuffer(body, "u1", count, at), dtype=np.uint8)
        else:
            out[name] = np.frombuffer(body, PLAIN[kind], count, at)
    return head["meta"], out
