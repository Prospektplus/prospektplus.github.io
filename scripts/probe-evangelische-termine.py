import json
from urllib.request import urlopen,Request
url="https://www.evangelische-termine.de/json?region=201,208&eventtype=1&dest=extern&exp-start=0&exp-period=30&itemsperpage=100"
with urlopen(Request(url,headers={"Accept":"application/json","User-Agent":"ProspektPlus"}),timeout=45) as r:
    print("HTTP",r.status)
    data=json.load(r)
print("Root type",type(data).__name__)
if isinstance(data,dict):
    print("Root keys",list(data))
    for k,v in data.items():
        if isinstance(v,list) and v:
            print("List",k,len(v),"first record",json.dumps(v[0],ensure_ascii=False)[:5000])
elif isinstance(data,list) and data:
    print("Records",len(data),json.dumps(data[0],ensure_ascii=False)[:5000])
if not data: raise ValueError("Empty response")
