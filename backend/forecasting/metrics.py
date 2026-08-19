import numpy as np
def metrics(actual, predicted):
    a=np.asarray(actual,dtype=float); p=np.asarray(predicted,dtype=float); e=a-p
    return {'mae':round(float(np.mean(np.abs(e))),4),'rmse':round(float(np.sqrt(np.mean(e**2))),4),'mape':round(float(np.mean(np.abs(e[a!=0]/a[a!=0]))*100),4) if np.any(a!=0) else 0,'smape':round(float(np.mean(2*np.abs(e)/(np.abs(a)+np.abs(p)+1e-9))*100),4),'wape':round(float(np.sum(np.abs(e))/(np.sum(np.abs(a))+1e-9)*100),4)}
