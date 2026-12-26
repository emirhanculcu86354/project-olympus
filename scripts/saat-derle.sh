#!/usr/bin/env bash
# Saat uygulamasını (saat/) OpenHarmony SDK ile derler → saat/build/out/olympus-saat-imzasiz.bin
# Kullanım: OHOS_SDK=<js ve toolchains klasörlerini içeren yer> scripts/saat-derle.sh     (Node 16 ve Java 11+ gerekir)
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; app="$root/saat"; b="$app/build"; src="$b/src/main"
loader="$OHOS_SDK/js/build-tools/ace-loader"
rm -rf "$b"; mkdir -p "$b"/{src,manifest,res,js,cache,img,out}
cp -r "$app/entry/src/main" "$src"
bundle=$(node -p "require('$src/config.json').app.bundleName")
node -e "
const c=require('$src/config.json'),a=c.module.abilities[0];
require('fs').writeFileSync('$b/manifest/manifest.json',JSON.stringify({appID:c.app.bundleName,versionName:c.app.version.name,versionCode:c.app.version.code,minPlatformVersion:c.app.apiVersion.compatible,appName:'Olympus',deviceType:c.module.deviceType,window:true,pages:c.module.js[0].pages,type:a.type}))"
# Simgeler saatin kendi resim biçimine çevrilir
(cd "$src/resources" && find . -name '*.png' -exec cp --parents {} "$b/img/" \;)
# mode debug: düz JS; bayt kodu saatin yazılım sürümüne bağlı olduğundan kullanılmaz
(cd "$loader" && aceModuleRoot="$src/js/default" aceModuleBuild="$b/js/default" aceManifestPath="$b/manifest/manifest.json" cachePath="$b/cache" img2bin=true iconPath="$b/img" \
  node ./node_modules/webpack/bin/webpack.js --config webpack.lite.config.js --env buildMode=debug --env deviceType=liteWearable) | tee "$b/derleme.txt"
! grep -qE "ERROR|COMPILE RESULT:FAIL" "$b/derleme.txt"
"$OHOS_SDK/toolchains/restool" -i "$src" -p "$bundle" -o "$b/res" -r "$b/res/ResourceTable.txt" -j "$src/config.json" -f
l="$b/lite"; mkdir -p "$l/assets/js" "$l/assets/entry"
cp "$b/res/config.json" "$l/"; cp -r "$b/js/." "$l/assets/js/"; rm -rf "$l/assets/js/default/_releaseMap"; find "$l/assets/js" -name '*.map' -delete
cp -r "$b/res/resources" "$l/assets/entry/"; cp -r "$b/img/." "$l/assets/entry/resources/"; cp "$b/res/resources.index" "$l/assets/entry/"
find "$l" -type f | sort
java -jar "$OHOS_SDK/js/build-tools/binary-tools/haptobin_tool.jar" --project-path "$l" --bin-path "$b/out/olympus-saat-imzasiz.bin"
ls -la "$b/out"; test -s "$b/out/olympus-saat-imzasiz.bin"
