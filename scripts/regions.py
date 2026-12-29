import math
# name: ((lon0,lon1,lat0,lat1), img zoom, elevation zoom, night zoom)
REG={'wide':((40,125,-20,55),5,5,5),'main':((66,98,4,36),8,8,8),
'mangalore':((74.3,75.6,12.2,13.5),11,10,None),'andaman':((92.3,94.2,11.2,12.7),11,10,None),
'aurangabad':((74.6,76.4,19.4,21.0),11,10,None),'ganga':((80.6,85.6,24.3,27.1),10,9,None),
'sahyadri':((72.4,74.4,17.4,19.6),11,10,None),'gokarna':((73.9,75.2,13.4,15.0),11,10,None),
'blr':((76.9,78.3,12.4,14.3),11,10,None),'kodai':((76.5,78.2,9.2,10.8),11,10,None),
'ellora':((75.10,75.25,19.96,20.09),14,12,None),
'delhi':((76.4,78.0,27.9,29.3),10,9,None),'chennai':((79.5,80.9,12.4,13.8),10,9,None),
'hyd':((77.8,79.2,16.7,18.1),10,9,None),'bbsr':((85.1,86.6,19.5,21.0),10,9,None)}
def tx(lon,z): return (lon+180)/360*2**z
def ty(lat,z): return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z
def rng(b,z): return int(tx(b[0],z)),int(tx(b[1],z)),int(ty(b[3],z)),int(ty(b[2],z))
