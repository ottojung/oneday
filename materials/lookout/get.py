import json,urllib.request,urllib.parse,time,os,re
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) pano-finder/1.0'}
def get(u):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
        except Exception as e: err=e; time.sleep(2+3*k)
    print('FAIL',u,err)
q=dict(action='query',format='json',generator='categorymembers',gcmtitle='Category:Views from the Vancouver Lookout',gcmtype='file',gcmlimit=200,prop='imageinfo',iiprop='size|url|extmetadata',iiurlwidth=1280,iiextmetadatafilter='LicenseShortName|Artist|DateTimeOriginal|ImageDescription')
d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(q)))
json.dump(d,open('meta.json','w'))
os.makedirs('t',exist_ok=True)
for p in sorted(d['query']['pages'].values(),key=lambda p:p['title']):
    if 'imageinfo' not in p: print('noinfo',p['title']); continue
    i=p['imageinfo'][0];m=i['extmetadata'];n=re.sub(r'\W+','_',p['title'][5:-4])+'.jpg'
    print(i['width'],i['height'],m.get('LicenseShortName',{}).get('value'),re.sub('<[^>]+>','',m.get('Artist',{}).get('value',''))[:30],m.get('DateTimeOriginal',{}).get('value','')[:20],n,flush=True)
    if not os.path.exists('t/'+n):
        b=get(i['thumburl']); 
        if b: open('t/'+n,'wb').write(b)
        time.sleep(.4)
print('DONE')
