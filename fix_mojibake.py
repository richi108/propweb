#!/usr/bin/env python3
"""แก้ภาษาไทยเพี้ยน (เธ/เน...) ที่เกิดจาก UTF-8 ถูกอ่านเป็น Windows-874 แล้วเซฟซ้ำ
ใช้: python fix_mojibake.py data/firms.json app.js ...   (สร้างไฟล์ .bak ให้ก่อน)"""
import re, sys, shutil

def to_bytes(s):
    out = bytearray()
    for ch in s:
        try: out += ch.encode('cp874')
        except UnicodeEncodeError:
            if ord(ch) < 256: out.append(ord(ch))
            else: raise
    return bytes(out)

PAT = re.compile(r'[\u0e00-\u0e7f\u0080-\u00ff\u2013\u2014\u2018-\u201e\u2020-\u2022\u2026\u2030\u2039\u203a\u20ac\u2122\u02c6\u02dc\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192]+')

def fix_run(m):
    s = m.group(0)
    try: return to_bytes(s).decode('utf-8')
    except Exception: return s

for path in sys.argv[1:]:
    raw = open(path, encoding='utf-8-sig').read()
    fixed = PAT.sub(fix_run, raw)
    shutil.copy(path, path + '.bak')
    open(path, 'w', encoding='utf-8', newline='').write(fixed)
    print(path, 'fixed' if fixed != raw else 'no change')