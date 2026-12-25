# FORM in 3D

One muscle body doing a barbell back squat. FORM opens this page in a full-screen panel from Barbell Back Squat (`open3d` in `../js/ui.js`), and it also works on its own.

Build after editing `src/` (no other build step exists in this repository):

```
npm install --no-save three@0.188.0 esbuild
npx esbuild 3d/src/main.js --bundle --minify --format=esm --outfile=3d/viewer.js
```

Credits and licences are in `LICENSES.txt`.

After any change here, raise `CACHE3D` in `../sw.js`, or phones keep the saved copy.
