#!/bin/sh
set -eu
mkdir -p docs/measurements
for n in 1 2 5 10 20; do
 duration=10
 if [ "$n" = "20" ]; then duration=${1:-120}; fi
 node --import tsx tests/load/run.ts "$n" "$duration" > "docs/measurements/load-$n.json"
 echo "completed $n"
done
