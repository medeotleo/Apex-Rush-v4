from kit import *
F=Foglio(); cielo(F); asfalto(F,[(0,40),(W,40),(W,H),(0,H)])
tre(F,8,20,1.0,'mistral'); dietro(F,190,120,.42,'aurora'); tre(F,120,118,.33,'cobalt',-1); casco(F,250,60,26); coppa(F,24,212,84); coppa(F,64,212,60,tipo=1); omino(F,100,212,76,'rosso',posa='lavora'); omino(F,136,212,60,'blu',cap=None,posa='alza'); omino(F,168,212,60,'bianco',cuffie=True,posa='radio')
dietro(F,190,160,.22,'falcon'); tre(F,240,170,.2,'solaris')
salva(F,'t0',5)
F=Foglio(); box(F); scaffale(F,200,84,40,46); tre(F,70,96,.85,'mistral'); fascio(F); salva(F,'t1')
