import { useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder } from 'react-native';
import type { FocusBox } from '../../../services/api/aiService';
import {
  computeImageRect,
  DEFAULT_FOCUS_BOX,
  FocusCorner,
  moveFocusBox,
  resizeFocusCorner,
} from './focusFrameMath';

const CORNERS: FocusCorner[] = ['tl', 'tr', 'bl', 'br'];

/** Manages draggable center box and 4 corner resize handles in normalized [0..1] image coords. */
export function useFocusFrame() {
  const [container, setContainer] = useState({ width: 0, height: 0 });
  const [imgSize, setImgSize] = useState<{ width: number; height: number } | null>(null);
  const [box, setBox] = useState<FocusBox>(DEFAULT_FOCUS_BOX);
  const [activePreset, setActivePreset] = useState<'close' | 'medium' | 'full' | 'custom'>('medium');

  const imageRect = useMemo(() => computeImageRect(container, imgSize), [container, imgSize]);
  const boxRef = useRef(box);
  boxRef.current = box;
  const rectRef = useRef(imageRect);
  rectRef.current = imageRect;
  const dragStartRef = useRef<FocusBox>(DEFAULT_FOCUS_BOX);

  const moveResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { dragStartRef.current = boxRef.current; },
    onPanResponderMove: (_evt, g) => {
      const { width, height } = rectRef.current;
      if (!width || !height) return;
      setActivePreset('custom');
      setBox(moveFocusBox(dragStartRef.current, g.dx / width, g.dy / height));
    },
  }), []);

  const cornerResponders = useMemo(() => {
    const map = {} as Record<FocusCorner, ReturnType<typeof PanResponder.create>>;
    for (const corner of CORNERS) {
      map[corner] = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: () => { dragStartRef.current = boxRef.current; },
        onPanResponderMove: (_evt, g) => {
          const { width, height } = rectRef.current;
          if (!width || !height) return;
          setActivePreset('custom');
          setBox(resizeFocusCorner(corner, dragStartRef.current, g.dx / width, g.dy / height));
        },
      });
    }
    return map;
  }, []);

  const applyPreset = (preset: 'close' | 'medium' | 'full') => {
    setActivePreset(preset);
    if (preset === 'close') setBox({ x: 0.24, y: 0.24, w: 0.52, h: 0.52 });
    else if (preset === 'full') setBox({ x: 0, y: 0, w: 1, h: 1 });
    else setBox(DEFAULT_FOCUS_BOX);
  };

  const onLayoutContainer = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setContainer({ width, height });
  };

  const onImageLoad = (w: number, h: number) => {
    if (w > 0 && h > 0) setImgSize({ width: w, height: h });
  };

  const focusPx = {
    left: imageRect.left + box.x * imageRect.width,
    top: imageRect.top + box.y * imageRect.height,
    width: box.w * imageRect.width,
    height: box.h * imageRect.height,
  };

  return { box, imgSize, activePreset, container, focusPx, moveResponder, cornerResponders, applyPreset, onLayoutContainer, onImageLoad };
}
