import json, scene1, scene2, kit
from paint import vista
for f in (scene1.driver, scene1.load, scene2.helmet, scene2.looks): vista(); f()
json.dump(list(kit.MANCA.values()), open('/tmp/l.json', 'w')); print(len(kit.MANCA))
