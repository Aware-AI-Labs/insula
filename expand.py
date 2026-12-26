import requests,json,re,datetime
from pathlib import Path
def fetch(path):
    url='https://api.worldbank.org/v2/'+path
    r=requests.get(url,timeout=45);r.raise_for_status()
    m,data=r.json();assert m['pages']==1
    return m,data
meta,rows=fetch('country?format=json&per_page=400')
places={r['id']:[r['name'],r['capitalCity']] for r in rows if r['region']['value']!='Aggregates' and re.fullmatch('[A-Z0-9]{3}',r['id'])}
result=[]
for k,title,unit in [('SP.POP.TOTL','Population','people'),('EG.ELC.RNEW.ZS','Renewable electricity','% of output'),('NY.GDP.MKTP.CD','GDP','US dollars'),('SP.DYN.LE00.IN','Life expectancy','years'),('IT.NET.USER.ZS','Internet use','% of population')]:
    m,values=fetch('country/all/indicator/'+k+'?format=json&date=2010:2024&per_page=6000')
    for code,(name,capital) in places.items():
        v=sorted([[int(r['date']),r['value']] for r in values if r['countryiso3code']==code and r['value'] is not None])
        while len(v)>0 and v[-1][0]-v[0][0]+1!=len(v):v.pop(0)
        if len(v)<3:continue
        assert '<' not in name and '>' not in name
        result.append(dict(country=name,capital=capital,title=title,unit=unit,values=v,url=f'https://api.worldbank.org/v2/country/{code}/indicator/{k}?date=2010:2024&format=json',updated=m['lastupdated']))
print(len(places),len(result))
Path('site/index-data.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False))
