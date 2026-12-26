#!/bin/sh
# 给新代码补 logo：先试 Parqet，再试 FMP。用法：./fetch-logo.sh NVDA TSLA
# 下载后请打开图片确认是这家公司（已知同名坑见同目录 README.md）。
set -u
cd "$(dirname "$0")"
for tk in "$@"; do
  tk=$(printf '%s' "$tk" | tr 'a-z' 'A-Z')
  if [ -f "$tk.svg" ] || [ -f "$tk.png" ]; then echo "$tk 已有，跳过"; continue; fi
  tmp=$(mktemp)
  code=$(curl -sL -o "$tmp" -w '%{http_code}' "https://assets.parqet.com/logos/symbol/$tk")
  if [ "$code" = 200 ] && [ -s "$tmp" ]; then
    # Parqet 有些文件挂着 svg 名其实是 PNG，按文件头判断
    if head -c 4 "$tmp" | grep -q "$(printf '\211PNG')"; then mv "$tmp" "$tk.png"; else mv "$tmp" "$tk.svg"; fi
    echo "$tk ← Parqet，请打开确认是不是这家公司"
    continue
  fi
  code=$(curl -sL -o "$tmp" -w '%{http_code}' "https://financialmodelingprep.com/image-stock/$tk.png")
  if [ "$code" = 200 ] && head -c 4 "$tmp" | grep -q "$(printf '\211PNG')"; then
    mv "$tmp" "$tk.png"; echo "$tk ← FMP，请打开确认是不是这家公司"
  else
    rm -f "$tmp"; echo "$tk 两个来源都没有，页面会先显示字母块"
  fi
done
