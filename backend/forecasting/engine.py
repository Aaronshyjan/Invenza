import numpy as np
from .metrics import metrics

def forecast(history, horizon=14, model='ensemble'):
    values = np.asarray(history, dtype=float)
    if not len(values): raise ValueError('No historical demand available')
    horizon = int(horizon)
    if model == 'naive': preds = np.repeat(values[-1], horizon)
    elif model == 'seasonal_naive': preds = np.array([values[-7 + (i % min(7,len(values)))] for i in range(horizon)])
    else:
        window = values[-7:] if len(values) >= 7 else values
        avg = window.mean(); trend = (window[-1]-window[0]) / max(1,len(window)-1)
        preds = np.maximum(0, avg + trend * np.arange(1,horizon+1))
    return {'model': model, 'horizon': horizon, 'predictions': [round(float(x),2) for x in preds], 'total': round(float(preds.sum()),2), 'average': round(float(preds.mean()),2)}

def evaluate(actual, predicted): return metrics(actual, predicted)
