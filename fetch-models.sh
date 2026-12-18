#!/bin/sh
# the two characters are CC0 sample models from the VRM project.
# they are not in the archive because of size; fetch them once before running.
set -e
mkdir -p vroid
curl -fsSL -o vroid/Sendagaya_Shino.vrm \
  https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sendagaya_Shino.vrm
curl -fsSL -o vroid/Sakurada_Fumiriya.vrm \
  https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sakurada_Fumiriya.vrm
ls -l vroid
