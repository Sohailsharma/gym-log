# Myocardium in 3D

One muscle body doing lifts: `?ex=squat`, `deadlift`, `curl`, `shoulder-press`, `flat-press`, `incline-press`, `lateral-raise`, `hammer-curl`, `incline-curl`, `rdl`, `lat-pulldown`, `cable-row`, `chest-row`, `rear-delt-fly`, `pressdown`, `overhead-triceps`, `cable-raise` or `machine-press`. Each exercise is a block in `src/exercises.js`, a clip in `model/` (shared where `clip` names another lift) and a still picture. Myocardium opens this page in a full-screen panel from the exercise (`IN3D` and `open3d` in `../js/ui.js`), and it also works on its own.

The squat plays its clip. The deadlift is worked out from knee and shin angles in its `hinge` block (after Escamilla et al. 2000, adjusted to this body's proportions); its clip only gives the standing pose and the timing. The dumbbell lifts use a `free` block: arm directions from bottom to top, plus the bench. Cable and machine lifts add `gear` (bar, stirrup, rope, row handle or levers, with the pulley's place) and often `hand`, the handle's path, from which the elbow is solved. Lifts where the legs or trunk move add `body` (hip, ankle, foot pitch, trunk tip and spine curl at each point of the rep) and `parts` (pads, plates, levers and the hip-thrust bar, which move with the body).

The app was called FORM before, so saved data, caches and code keep `form-` names. Do not rename those: logs would be lost.

Build after editing `src/` (no other build step exists in this repository):

```
npm install --no-save three@0.188.0 esbuild
npx esbuild 3d/src/main.js --bundle --minify --format=esm --outfile=3d/viewer.js
```

Credits and licences are in `LICENSES.txt`.

After any change here, raise `CACHE3D` in `../sw.js`, or phones keep the saved copy.
