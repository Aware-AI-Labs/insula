import requests,json,datetime
index=[]
for c,name in [('JPN','Japan'),('ISL','Iceland'),('PRT','Portugal'),('KEN','Kenya'),('BRA','Brazil'),('USA','United States'),('IND','India'),('CAN','Canada')]:
    for k,title,unit in [('SP.POP.TOTL','Population','people'),('EG.ELC.RNEW.ZS','Renewable electricity','% of output')]:
        url=f'https://api.worldbank.org/v2/country/{c}/indicator/{k}?date=2010:2024&format=json'
        meta,rows=requests.get(url,timeout=15).json()
        assert meta['pages']==1
        values=sorted([[int(r['date']),r['value']] for r in rows if r['value'] is not None and r['countryiso3code']==c and r['indicator']['id']==k])
        assert len(values)>5 and all(a[0]+1==b[0] for a,b in zip(values,values[1:]))
        index.append(dict(country=name,title=title,unit=unit,values=values,url=url,updated=meta['lastupdated']))
open('site/data.json','w').write(json.dumps(index,allow_nan=False,indent=1))
