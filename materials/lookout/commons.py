import sys,json,urllib.request,urllib.parse
def api(**k):
    k.update(action='query',format='json',prop='imageinfo',iiprop='size|url|extmetadata',iiextmetadatafilter='LicenseShortName|DateTimeOriginal')
    r=urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(k),headers={'User-Agent':'Mozilla/5.0 pano-finder'})
    return json.load(urllib.request.urlopen(r,timeout=20))
def show(d,minr):
    for p in d.get('query',{}).get('pages',{}).values():
        i=p.get('imageinfo',[{}])[0]
        if i.get('width') and i['width']/i['height']>=minr: print(f"{i['width']}x{i['height']}",round(i['width']/i['height'],1),i['extmetadata'].get('LicenseShortName',{}).get('value'),p['title'])
for a in sys.argv[2:]:
    print('##',a)
    try:
        if a.startswith('Category:'): show(api(generator='categorymembers',gcmtitle=a,gcmtype='file',gcmlimit=200),float(sys.argv[1]))
        else: show(api(generator='search',gsrsearch=a,gsrnamespace=6,gsrlimit=80),float(sys.argv[1]))
    except Exception as e: print(e)
