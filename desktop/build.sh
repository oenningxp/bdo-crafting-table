#!/bin/sh
# Builds "BDO Crafting Table.exe" with the current public/ folder compiled in.
# Offline build here uses local clones: GOFLAGS=-mod=mod plus the replace lines below.
set -e
cd "$(dirname "$0")"
rm -rf site && mkdir site
cp -r ../public/. site/
rm -rf site/download
cp go.mod go.mod.bak
[ -n "$DEPS" ] && printf '\nreplace github.com/jchv/go-webview2 => %s/go-webview2\nreplace github.com/jchv/go-winloader => %s/go-winloader\nreplace golang.org/x/sys => %s/xsys\n' "$DEPS" "$DEPS" "$DEPS" >> go.mod
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags="-s -w -H windowsgui" -o "BDO Crafting Table.exe" .
mv go.mod.bak go.mod
rm -rf site
