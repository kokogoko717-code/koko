import cv2,numpy as np
P=np.array([(222,374),(221,385),(223,396),(231,415),(238,431),(248,443),(262,450),(285,475),(420,482),(442,462),(454,453),(467,444),(476,430),(477,418),(474,402),(466,388),(453,375),(443,368),(443.3,340),(443.8,320),(441.5,311),(434,301),(422,290.5),(410,285),(390,274),(370,263.5),(362,259.5),(353,256.5),(347,256.5),(340,261),(333,270),(328,279),(322,286),(309,304),(293.5,336),(290.5,340.5),(268,340),(247,347),(230,360)],np.float32)
Z=np.array([(130,120),(580,120),(580,455),(446,462),(400,412),(300,412),(262,448),(130,440)],np.float32)
def mask(p,b):
    m=np.zeros((1280*3,720*3),np.uint8);cv2.fillPoly(m,[np.round((p+.5)*3*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return cv2.GaussianBlur(cv2.resize(m,(720,1280),interpolation=cv2.INTER_AREA).astype(np.float32)/255,(0,0),b)
HAT=np.clip((mask(P,1.1)-.30)/.6,0,1);ZONE=mask(Z,2.5)
B1=np.array([(200,300),(289,300),(289,344),(270,358),(250,372),(243,388),(252,425),(256,440),(256,470),(200,470)],np.float32);B2=np.array([(446,350),(500,350),(500,480),(447,480),(447,455),(458,430),(460,410),(452,390),(444,376)],np.float32)
BAND=np.maximum(mask(B1,1.2),mask(B2,1.2))
X0,Y0,X1,Y1=296,264,440,400
g=lambda f:cv2.GaussianBlur(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(0,0),1.2).astype(np.float32)
T=g(cv2.imread('w2/ref.png'))[Y0:Y1,X0:X1].copy()
class Track:
    w=None
    def __call__(s,f8):
        G=g(f8)
        if s.w is None:
            r=cv2.matchTemplate(G[200:480,220:520],T,cv2.TM_CCOEFF_NORMED);_,v,_,l=cv2.minMaxLoc(r)
            s.w=np.array([[1,0,l[0]+220],[0,1,l[1]+200]],np.float32)
        s.cc,s.w=cv2.findTransformECC(T,G,s.w,cv2.MOTION_AFFINE,(3,40,1e-5),None,3)
        M=np.vstack([s.w,[0,0,1]])@np.array([[1,0,-X0],[0,1,-Y0],[0,0,1]]);return M[:2].astype(np.float32)
