"""Single-class fixed-threshold image/instance metrics at IoU .5; no score fusion."""
import time


def iou(a,b):
    left=max(a[0],b[0]); top=max(a[1],b[1]); right=min(a[2],b[2]); bottom=min(a[3],b[3])
    intersection=max(0,right-left)*max(0,bottom-top)
    return intersection/max(1e-12,(a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-intersection)


def predictions(model, rows, image_size):
    result=[]
    for row in rows:
        started=time.monotonic()
        pred=model.predict(row['path'], conf=.05, iou=.6, imgsz=image_size, device='cpu',verbose=False)[0]
        boxes=pred.boxes
        result.append({'id':row['id'],'negative':row['negative'],'truth':row['boxes'],
                       'boxes':boxes.xyxyn.tolist(),'scores':boxes.conf.tolist(),
                       'classes':[model.names[int(c)] for c in boxes.cls.tolist()],
                       'latencyMs':(time.monotonic()-started)*1000})
    return result


def summarize(predictions, threshold, class_name=None):
    tp=fp=fn=covered=false_images=0
    for row in predictions:
        truth=[]
        for box in row['truth']:
            if class_name is not None and box['className']!=class_name:
                continue
            x,y,w,h=box['xywh'];truth.append((box['className'], [x-w/2,y-h/2,x+w/2,y+h/2]))
        used=set(); selected=sorted([(s,c,b) for b,s,c in zip(row['boxes'],row['scores'],row['classes']) if s>=threshold and (class_name is None or c==class_name)], key=lambda item: -item[0])
        covered+=bool(selected);false_images+=bool(selected) and row['negative']
        for _, predicted_class, box in selected:
            matches=[(iou(box,t),i) for i,(true_class,t) in enumerate(truth) if i not in used and predicted_class==true_class]
            overlap,index=max(matches,default=(0,-1))
            if overlap>=.5:
                tp+=1;used.add(index)
            else:
                fp+=1
        fn+=len(truth)-len(used)
    precision=tp/max(1,tp+fp);recall=tp/max(1,tp+fn)
    return {'precision':precision,'recall':recall,'f1':2*precision*recall/max(1e-12,precision+recall),
            'truePositives':tp,'falsePositives':fp,'falseNegatives':fn,'images':len(predictions),
            'recognitionCoverage':covered/max(1,len(predictions)), 'falsePositiveImages':false_images,
            'meanLatencyMs':sum(r['latencyMs'] for r in predictions)/max(1,len(predictions))}


def measure(model,rows,threshold,image_size,class_name=None):
    return summarize(predictions(model,rows,image_size),threshold,class_name)
