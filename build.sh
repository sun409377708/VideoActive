#!/bin/sh
set -e
cd "$(dirname "$0")"
node_modules/.bin/esbuild app.tsx --bundle --minify --define:process.env.NODE_ENV='"production"' --outfile=web/app.js
