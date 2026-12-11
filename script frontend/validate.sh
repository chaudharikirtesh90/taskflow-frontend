#!/usr/bin/env bash
curl -fsS http://127.0.0.1/ | grep -qi "<div id=\"root\"" && echo "frontend ok" || { echo "frontend check failed"; exit 1; }