#!/usr/bin/env python3
"""把 api/pixel.json 同步生成 api/pixel.js（前端实际加载的 JSONP 形式）。

用法: python3 sync_pixel_js.py
约定:
  api/pixel.json  = 唯一真源 (source of truth)
  api/pixel.js    = 生成物 (window.PIXEL_CANVAS = <json>;)
"""
import io, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'api', 'pixel.json')
OUT = os.path.join(HERE, 'api', 'pixel.js')

def main():
    with io.open(SRC, encoding='utf-8') as f:
        data = json.load(f)
    data.setdefault('w', 1080); data.setdefault('h', 560)
    data['pixels'] = {str(k): int(v) & 0xFFFFFF for k, v in (data.get('pixels') or {}).items()}
    # 稳定排序，输出可 diff（避免每次排版变动产生噪声提交）
    data['pixels'] = {k: data['pixels'][k] for k in sorted(data['pixels'], key=lambda s: int(s))}
    js = ('/* GENERATED — 不要手改。源数据：api/pixel.json；重新生成：python3 sync_pixel_js.py */\n'
          'window.PIXEL_CANVAS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    with io.open(OUT, 'w', encoding='utf-8') as f:
        f.write(js)
    print('api/pixel.js 已更新，共 %d 颗像素' % len(data['pixels']))

if __name__ == '__main__':
    main()
