"""
Expo Go için statik güncelleme (expo-updates protokolü) üretir.
Kullanım:
  npx expo export -p android -p ios --output-dir /tmp/goexp
  npx expo config --json --type public > /tmp/goexp/config.json
  python3 scripts/expo-go-static.py /tmp/goexp expo-go <taban-url>
Çıktı: expo-go/android.json, expo-go/ios.json, paketler ve varlıklar.
Taban URL'deki manifest'i Expo Go'da exps://... bağlantısıyla açın.
"""
import base64, hashlib, json, mimetypes, os, shutil, sys, uuid, datetime

src, out, base = sys.argv[1], sys.argv[2], sys.argv[3].rstrip('/')
meta = json.load(open(os.path.join(src, 'metadata.json')))
config = json.load(open(os.path.join(src, 'config.json')))
sdk = config['sdkVersion']
mimetypes.add_type('font/ttf', '.ttf')

def info(path):
    b = open(path, 'rb').read()
    return base64.urlsafe_b64encode(hashlib.sha256(b).digest()).decode().rstrip('='), hashlib.md5(b).hexdigest()

shutil.rmtree(out, ignore_errors=True)
os.makedirs(os.path.join(out, 'assets'))
now = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
for platform, fm in meta['fileMetadata'].items():
    bundle_src = os.path.join(src, fm['bundle'])
    bname = f'{platform}-' + os.path.basename(bundle_src)
    shutil.copy(bundle_src, os.path.join(out, bname))
    h, k = info(bundle_src)
    assets = []
    for a in fm['assets']:
        p = os.path.join(src, a['path'])
        ah, ak = info(p)
        name = os.path.basename(a['path'])
        dst = os.path.join(out, 'assets', name)
        if not os.path.exists(dst):
            shutil.copy(p, dst)
        assets.append({
            'hash': ah, 'key': ak, 'fileExtension': '.' + a['ext'],
            'contentType': mimetypes.guess_type('x.' + a['ext'])[0] or 'application/octet-stream',
            'url': f'{base}/assets/{name}',
        })
    manifest = {
        'id': str(uuid.uuid5(uuid.NAMESPACE_URL, h + platform)),
        'createdAt': now,
        'runtimeVersion': f'exposdk:{sdk}',
        'launchAsset': {'hash': h, 'key': k, 'contentType': 'application/javascript', 'fileExtension': '.bundle', 'url': f'{base}/{bname}'},
        'assets': assets,
        'metadata': {},
        'extra': {'expoClient': config},
    }
    json.dump(manifest, open(os.path.join(out, f'{platform}.json'), 'w'), ensure_ascii=False)
    print(platform, len(assets), 'varlık')
