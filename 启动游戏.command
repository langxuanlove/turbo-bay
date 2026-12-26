#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=8765
if ! command -v node >/dev/null; then
  printf '\n需要 Mac 上的 Node.js 18 或更高版本。iPad 和手机不用安装任何软件。\n'
  read -r "?按回车退出"
  exit 1
fi
if curl -fsS --max-time 2 http://127.0.0.1:8765/api/info 2>/dev/null | grep -q '"game":"turbobay"'; then
  open http://127.0.0.1:8765/pair
  echo "房间服务已开启，请保留原来的服务窗口。"
  exit
fi
( for i in {1..24}; do
  if curl -fsS --max-time 1 http://127.0.0.1:8765/api/info 2>/dev/null | grep -q '"game":"turbobay"'; then
    open http://127.0.0.1:8765/pair
    exit
  fi
  sleep 0.35
done ) &
exec caffeinate -i node server.cjs
