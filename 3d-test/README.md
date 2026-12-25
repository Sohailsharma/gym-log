# 3D squat test

A stand-alone test page, not part of the FORM app. It shows one muscle body doing a barbell back squat, to see how it looks and runs on a real phone.

Build after editing `src/` (no other build step exists in this repository):

```
npm install --no-save three@0.188.0 esbuild
npx esbuild 3d-test/src/main.js --bundle --minify --format=esm --outfile=3d-test/viewer.js
```

Credits and licences are in `LICENSES.txt`.
